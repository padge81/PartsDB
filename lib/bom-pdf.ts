import { jsPDF } from "jspdf";
import { fitBomPhoto, type PreparedBomRow } from "./bom-export.ts";

// The standard PDF font matches the existing Workshop PDF exporter.
const clean = (text: string) => text.replace(/[\u2010-\u2015]/g, "-").replace(/[^\x20-\x7E\xA0-\xFF\n\r\t]/g, "?");
const widths = [25, 13, 58, 44, 22, 55, 60];
const labels = ["Picture", "Qty", "Part / manufacturer PN", "Preferred supplier / PN", "Supply type", "Compatible machines", "Notes"];

export function createBomPdf(rows: PreparedBomRow[], now = new Date()) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  doc.setProperties({ title: "PartsDB - Bill of materials", author: "PartsDB" });
  const left = 10, bottom = 195, lineHeight = 4;
  let y = 0;
  const links: { page: number; x: number; y: number; row: number }[] = [];
  function heading(continued: boolean) {
    doc.setFont("helvetica", "bold"); doc.setFontSize(16); doc.setTextColor(23, 43, 60);
    doc.text(`PartsDB - Bill of materials${continued ? " (continued)" : ""}`, left, 17);
    doc.setFont("helvetica", "normal"); doc.setFontSize(9);
    doc.text(`Exported ${now.toLocaleDateString("en-AU")} | ${rows.length} parts | Select a picture to view its larger copy.`, left, 24);
    doc.setFillColor(232, 237, 240); doc.rect(left, 29, 277, 13, "F");
    doc.setFont("helvetica", "bold"); doc.setFontSize(8);
    let x = left;
    labels.forEach((label, i) => { doc.text(doc.splitTextToSize(label, widths[i] - 4), x + 2, 34, { lineHeightFactor: 1.2 }); x += widths[i]; });
    y = 42;
  }
  heading(false);
  rows.forEach((item, index) => {
    doc.setFont("helvetica", "normal"); doc.setFontSize(9);
    const values = [item.photo ? "" : "No picture", String(item.quantity), `${item.description}${item.manufacturerPartNumber ? "\nPN: " + item.manufacturerPartNumber : ""}`, `${item.supplier || "-"}${item.supplierPartNumber ? "\nPN: " + item.supplierPartNumber : ""}`, item.supplyType, item.machines, item.notes];
    const columns: string[][] = values.map((value, col) => doc.splitTextToSize(clean(value), widths[col] - 4));
    let offset = 0;
    const totalLines = Math.max(1, ...columns.map(lines => lines.length));
    while (offset < totalLines) {
      const needed = Math.max(offset === 0 ? 27 : 12, (totalLines - offset) * lineHeight + 6);
      if (y > 42 && y + Math.min(needed, bottom - 42) > bottom) { doc.addPage(); heading(true); }
      const count = Math.min(totalLines - offset, Math.floor((bottom - y - 6) / lineHeight));
      const height = Math.max(offset === 0 ? 27 : 12, count * lineHeight + 6);
      doc.setFillColor(...(index % 2 ? [245, 247, 248] : [255, 255, 255]) as [number, number, number]);
      doc.rect(left, y, 277, height, "F");
      doc.setDrawColor(220, 228, 232); doc.line(left, y + height, 287, y + height);
      doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(23, 43, 60);
      let x = left;
      columns.forEach((lines, col) => { const chunk = lines.slice(offset, offset + count); if (chunk.length) doc.text(chunk, x + 2, y + 5, { lineHeightFactor: lineHeight / (9 * 25.4 / 72) }); x += widths[col]; });
      if (item.photo && offset === 0) {
        const size = fitBomPhoto(item.photo, 21, 20);
        doc.addImage(item.photo.data, "JPEG", left + (25 - size.width) / 2, y + 2, size.width, size.height, `bom-${index}`);
        doc.setFontSize(7); doc.setTextColor(23, 98, 138); doc.text("Larger picture", left + 2, y + 25);
        links.push({ page: doc.getNumberOfPages(), x: left, y, row: index });
      }
      offset += count; y += height;
      if (offset < totalLines) { doc.addPage(); heading(true); }
    }
  });
  const summaryPages = doc.getNumberOfPages();
  const photoPages = new Map<number, number>();
  rows.forEach((item, index) => {
    if (!item.photo) return;
    doc.addPage(); photoPages.set(index, doc.getNumberOfPages());
    doc.setFont("helvetica", "bold"); doc.setFontSize(14); doc.setTextColor(23, 43, 60);
    doc.text(`Part ${index + 1} - Larger picture`, left, 17);
    doc.setFont("helvetica", "normal"); doc.setFontSize(9);
    const titleLines: string[] = doc.splitTextToSize(clean(item.description), 245);
    // The complete description stays in the summary; leave room for the actual picture here.
    doc.text(titleLines.slice(0, 3), left, 24);
    doc.setTextColor(23, 98, 138); doc.textWithLink("Back to BOM", 262, 17, { pageNumber: links.find(link => link.row === index)?.page ?? 1 });
    const start = 26 + Math.min(titleLines.length, 3) * 4;
    const size = fitBomPhoto(item.photo, 277, 191 - start);
    doc.addImage(item.photo.data, "JPEG", left + (277 - size.width) / 2, start + (191 - start - size.height) / 2, size.width, size.height, `bom-${index}`);
  });
  links.forEach(link => { doc.setPage(link.page); doc.link(link.x, link.y, 25, 27, { pageNumber: photoPages.get(link.row)! }); });
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page); doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(95, 110, 120);
    doc.text(`${page <= summaryPages ? "BOM" : "Pictures"} | ${page} / ${pages}`, 287, 204, { align: "right" });
  }
  return doc;
}
