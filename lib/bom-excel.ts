import ExcelJS from "exceljs";
import { fitBomPhoto, type PreparedBomRow } from "./bom-export.ts";

const headers = ["Photo", "Quantity", "Part description", "Manufacturer part number", "Preferred supplier", "Supplier part number", "Supply type", "Compatible machines", "Notes", "Larger picture"];
const widths = [15, 10, 38, 26, 26, 26, 18, 38, 40, 20];
// ExcelJS accepts native coordinate models, while its declaration requires the concrete Anchor class.
function anchor(nativeCol: number, nativeColOff: number, nativeRow: number, nativeRowOff: number) {
  return { nativeCol, nativeColOff, nativeRow, nativeRowOff } as ExcelJS.Anchor;
}

export async function createBomExcel(rows: PreparedBomRow[], now = new Date()) {
  const book = new ExcelJS.Workbook();
  book.creator = "PartsDB"; book.created = now; book.modified = now;
  const sheet = book.addWorksheet("BOM", { views: [{ state: "frozen", ySplit: 5 }], pageSetup: { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: "1:5" } });
  sheet.columns = widths.map(width => ({ width }));
  sheet.mergeCells("A2:J2"); sheet.getCell("A2").value = "PartsDB - Bill of materials";
  sheet.getCell("A2").font = { name: "Arial", size: 14, bold: true };
  sheet.getRow(2).height = 24;
  sheet.mergeCells("A3:J3"); sheet.getCell("A3").value = `Exported ${now.toLocaleDateString("en-AU")} | ${rows.length} parts | Main catalogue picture; larger pictures on the Photos sheet.`;
  sheet.getRow(3).height = 20;
  sheet.getRow(5).values = headers; sheet.getRow(5).height = 30;
  sheet.getRow(5).eachCell(cell => { cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8EDF0" } }; cell.font = { name: "Arial", size: 10, bold: true }; cell.alignment = { vertical: "middle", wrapText: true }; });
  sheet.autoFilter = { from: "A5", to: `J${5 + rows.length}` };
  const photos = rows.some(row => row.photo) ? book.addWorksheet("Photos", { views: [{ showGridLines: false }], pageSetup: { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 } }) : null;
  if (photos) photos.columns = Array.from({ length: 12 }, () => ({ width: 12 }));
  let pictureRow = 2;
  rows.forEach((item, index) => {
    const number = index + 6;
    const values = [item.photo ? "" : "No picture", item.quantity, item.description, item.manufacturerPartNumber, item.supplier, item.supplierPartNumber, item.supplyType, item.machines, item.notes, ""];
    const row = sheet.getRow(number); row.values = values;
    const lines = Math.max(...values.map((value, col) => String(value).split("\n").reduce((count, text) => count + Math.max(1, Math.ceil(text.length / (widths[col] - 2))), 0)));
    row.height = Math.min(409, Math.max(76, lines * 13 + 12));
    row.eachCell({ includeEmpty: true }, cell => {
      cell.font = { name: "Arial", size: 10 };
      cell.alignment = { vertical: "top", wrapText: true };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: index % 2 ? "FFF5F7F8" : "FFFFFFFF" } };
      cell.border = { bottom: { style: "thin", color: { argb: "FFDDE3E7" } } };
    });
    sheet.getCell(number, 2).numFmt = "0";
    if (!item.photo || !photos) return;
    const imageId = book.addImage({ base64: item.photo.data, extension: "jpeg" });
    const small = fitBomPhoto(item.photo, 90, 84);
    const inset = (110 - small.width) / 2;
    // Two-cell anchors avoid ExcelJS's invalid editAs attribute on one-cell anchors.
    // Native offsets are EMUs (9,525 per pixel), so wide/portrait pictures keep their ratio.
    sheet.addImage(imageId, {
      tl: anchor(0, Math.round(inset * 9525), number - 1, 5 * 9525),
      br: anchor(0, Math.round((inset + small.width) * 9525), number - 1, Math.round((5 + small.height) * 9525)),
      editAs: "oneCell",
    });
    const title = `Part ${index + 1}: ${item.description}`;
    photos.mergeCells(`A${pictureRow}:L${pictureRow}`); photos.getCell(`A${pictureRow}`).value = title;
    photos.getCell(`A${pictureRow}`).font = { name: "Arial", size: 14, bold: true };
    photos.getCell(`A${pictureRow}`).alignment = { wrapText: true, vertical: "top" };
    photos.getRow(pictureRow).height = Math.max(28, Math.ceil(title.length / 110) * 18);
    photos.getCell(`A${pictureRow + 1}`).value = { text: "Back to BOM", hyperlink: `#'BOM'!C${number}` };
    photos.getCell(`A${pictureRow + 1}`).font = { name: "Arial", size: 10, color: { argb: "FF17628A" }, underline: true };
    for (let at = pictureRow + 2; at <= pictureRow + 31; at++) photos.getRow(at).height = 15;
    const large = fitBomPhoto(item.photo, 1000, 580);
    photos.addImage(imageId, {
      tl: anchor(0, 0, pictureRow + 1, 0),
      br: anchor(Math.floor(large.width / 89), Math.round((large.width % 89) * 9525), pictureRow + 1 + Math.floor(large.height / 20), Math.round((large.height % 20) * 9525)),
      editAs: "oneCell",
    });
    photos.getRow(pictureRow + 32).addPageBreak();
    const link = sheet.getCell(number, 10);
    link.value = { text: "View picture", hyperlink: `#'Photos'!A${pictureRow}` };
    link.font = { name: "Arial", size: 10, color: { argb: "FF17628A" }, underline: true };
    pictureRow += 34;
  });
  sheet.pageSetup.printArea = `A1:J${5 + rows.length}`;
  if (photos) photos.pageSetup.printArea = `A1:L${pictureRow - 1}`;
  const bytes = await book.xlsx.writeBuffer();
  return new Blob([new Uint8Array(bytes)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
