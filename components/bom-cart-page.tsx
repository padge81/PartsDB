"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { PartThumbnail, type PartThumbnailImage } from "./part-thumbnail";
import { AppShell } from "./app-shell";
import {CopyValueButton} from "./copy-value-button";
import {readAllRows} from "../lib/machine-compatibility";
import { BoxIcon } from "./icons";
import { clearBomCart, removeFromBom, updateBomItem, useBomCart } from "../lib/bom-cart";
import { getSupabaseBrowserClient } from "../lib/supabase";
import { useSupplyTypes } from "../lib/use-supply-types";
import { bomFilename, downloadBom, prepareBomExport, prepareBomPhoto, type BomExportRow } from "../lib/bom-export";

type PartInfo = { part_images?: PartThumbnailImage[]; id: string; description: string; manufacturer_part_number: string | null; supply_type: string };
type SupplierInfo = { part_id: string; supplier_part_number: string | null; supplier?: { name: string } | null };
type MachineInfo = { part_id: string; machine?: { name: string | null; model: string | null; manufacturer?: { name: string } | null } | null };

function csvCell(value: string | number) { const text = String(value), safe = typeof value === "string" && /^\s*[=+@-]/.test(text) ? `'${text}` : text; return `"${safe.replaceAll('"', '""')}"`; }

function BomQuantity({ partId, quantity, description, disabled }: { partId: string; quantity: number; description: string; disabled: boolean }) {
  const [draft, setDraft] = useState<string | null>(null);
  return <label>Quantity<input type="number" inputMode="numeric" min="1" step="1" disabled={disabled} aria-label={`Quantity for ${description}`} value={draft ?? quantity}
    onChange={event => {
      const text = event.target.value;
      setDraft(text);
      const value = Number(text);
      if (text.trim() && Number.isSafeInteger(value) && value >= 1) updateBomItem(partId, { quantity: value });
    }}
    onBlur={() => setDraft(null)}
    onKeyDown={event => { if (event.key === "Enter") event.currentTarget.blur(); }}/></label>;
}

export function BomCartPage() {
  const cart = useBomCart(), supplyTypes = useSupplyTypes();
  const [parts, setParts] = useState<PartInfo[]>([]), [suppliers, setSuppliers] = useState<SupplierInfo[]>([]), [machines, setMachines] = useState<MachineInfo[]>([]), [loadedKey, setLoadedKey] = useState("");
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);
  const [exporting, setExporting] = useState<"" | "Excel" | "PDF">("");
  const exportLock = useRef(false);
  const [exportError, setExportError] = useState("");
  const partIds = useMemo(() => cart.map((item) => item.partId), [cart]);
  const partIdsKey = partIds.join(",");
  const loading = Boolean(partIdsKey && loadedKey !== partIdsKey);
  const missingParts = !loading && cart.some(item => !parts.some(part => part.id === item.partId));
  const exportDisabled = !cart.length || loading || !!loadError || missingParts || !!exporting;
  useEffect(() => {
    const supabase = getSupabaseBrowserClient(), requestedIds = partIdsKey ? partIdsKey.split(",") : []; if (!supabase || !requestedIds.length) return;
    let alive = true;
    Promise.all([
      readAllRows((from,to)=>supabase.from("parts").select("id,description,manufacturer_part_number,supply_type,part_images(id,storage_path,caption,sort_order)").in("id", requestedIds).order("id").range(from,to)),
      readAllRows((from,to)=>supabase.from("part_suppliers").select("part_id,supplier_part_number,supplier:companies(name)").in("part_id", requestedIds).eq("preference_rank", 1).eq("is_active", true).order("part_id").order("id").range(from,to)),
      readAllRows((from,to)=>supabase.from("part_machines").select("part_id,machine:machines(name,model,manufacturer:companies(name))").in("part_id", requestedIds).order("part_id").order("machine_id").range(from,to)),
    ]).then(([partResult, supplierResult, machineResult]) => {
      if (!alive) return;
      const failure = partResult.error || supplierResult.error || machineResult.error;
      if (failure) { setLoadError("BOM details could not be loaded. Please retry before exporting."); setLoadedKey(partIdsKey); return; }
      setLoadError(""); setParts((partResult.data ?? []) as PartInfo[]); setSuppliers((supplierResult.data ?? []) as unknown as SupplierInfo[]); setMachines((machineResult.data ?? []) as unknown as MachineInfo[]); setLoadedKey(partIdsKey);
    }).catch(() => { if (alive) { setLoadError("BOM details could not be loaded. Please retry before exporting."); setLoadedKey(partIdsKey); } });
    return () => { alive = false; };
  }, [partIdsKey, retry]);

  function exportRows(): BomExportRow[] {
    return cart.map(item => {
      const part = parts.find(row => row.id === item.partId)!, supplier = suppliers.find(row => row.part_id === item.partId);
      return { quantity: item.quantity, description: part.description, manufacturerPartNumber: part.manufacturer_part_number ?? "", supplier: supplier?.supplier?.name ?? "", supplierPartNumber: supplier?.supplier_part_number ?? "", supplyType: supplyTypes.find(type => type.code === part.supply_type)?.name ?? part.supply_type, machines: machines.filter(row => row.part_id === item.partId).map(row => [row.machine?.manufacturer?.name, row.machine?.name, row.machine?.model].filter(Boolean).join(" · ")).join("; "), notes: item.notes, imagePath: [...(part.part_images ?? [])].sort((a, b) => a.sort_order - b.sort_order || a.id.localeCompare(b.id))[0]?.storage_path };
    });
  }
  function exportCsv() {
    if (exportDisabled || exportLock.current) return;
    setExportError("");
    const header = ["Quantity", "Part description", "Manufacturer part number", "Preferred supplier", "Preferred supplier part number", "Supply type", "Compatible machines", "Notes"];
    const rows = exportRows().map(row => [row.quantity, row.description, row.manufacturerPartNumber, row.supplier, row.supplierPartNumber, row.supplyType, row.machines, row.notes]);
    const csv = [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
    downloadBom(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }), bomFilename("csv"));
  }
  async function exportPictures(format: "Excel" | "PDF") {
    if (exportDisabled || exportLock.current) return;
    exportLock.current = true; setExporting(format); setExportError("");
    try {
      const snapshot = exportRows();
      const db = getSupabaseBrowserClient();
      const rows = await prepareBomExport(snapshot, async path => {
        if (!db) throw new Error("Could not connect to the picture store. Please retry.");
        const { data, error } = await db.storage.from("part-images").download(path);
        if (error || !data) throw new Error("A BOM picture could not be loaded. Please retry. No file was created.");
        return prepareBomPhoto(data);
      });
      if (format === "Excel") {
        const { createBomExcel } = await import("../lib/bom-excel");
        downloadBom(await createBomExcel(rows), bomFilename("xlsx"));
      } else {
        const { createBomPdf } = await import("../lib/bom-pdf");
        downloadBom(createBomPdf(rows).output("blob"), bomFilename("pdf"));
      }
    } catch (error) { setExportError(error instanceof Error ? error.message : "BOM export failed. Please retry."); }
    finally { exportLock.current = false; setExporting(""); }
  }
  function clear() { if (!exportLock.current && window.confirm("Clear every part from this BOM cart?")) clearBomCart(); }

  return <AppShell>{() => <main className="workspace bom-workspace">
    <section className="workspace-heading"><div><p className="eyebrow accent">Session list</p><h1>BOM Cart</h1><p>Adjust quantities and notes, then export the completed list.</p><p>Excel and PDF include the main picture for each part, with thumbnails and larger copies. CSV is text only.</p></div><div className="heading-actions"><button type="button" className="button secondary" disabled={!cart.length || !!exporting} onClick={clear}>Clear cart</button><button type="button" className="button secondary" disabled={exportDisabled} onClick={exportCsv}>Export CSV</button><button type="button" className="button primary" disabled={exportDisabled} onClick={() => void exportPictures("Excel")}>Export Excel</button><button type="button" className="button secondary" disabled={exportDisabled} onClick={() => void exportPictures("PDF")}>Download PDF</button></div></section>
    {exporting && <p className="form-message" role="status">Preparing {exporting} with pictures…</p>}
    {exportError && <p className="form-message" role="alert">{exportError}</p>}
    {missingParts && !loadError && <p className="form-message" role="alert">Some parts are unavailable. Remove those lines or reload before exporting.</p>}
    {loadError && !!cart.length && <p className="form-message" role="alert">{loadError} <button type="button" className="button secondary compact" disabled={loading} onClick={()=>{setLoadedKey("");setRetry(value=>value+1);}}>Retry</button></p>}
    {!cart.length ? <section className="detail-state bom-empty"><BoxIcon/><h1>Your BOM cart is empty</h1><p>Add parts while searching or viewing a part record.</p><Link className="button primary" href="/parts/search">Browse parts</Link></section> : <section className="bom-list">
      <div className="bom-head"><span>Part</span><span>Preferred supplier</span><span>Quantity</span><span>Notes</span><span></span></div>
      {cart.map((item) => { const part = parts.find((row) => row.id === item.partId), supplier = suppliers.find((row) => row.part_id === item.partId); return <article className="bom-row" key={item.partId}>
        <div className="bom-part-copy">
          <PartThumbnail images={part?.part_images} description={part?.description ?? "Part"}/>
          <div className="bom-part-text">
          <div className="value-with-copy"><a href={`/parts/${item.partId}`}><strong>{part?.description ?? (loading ? "Loading part…" : "Unavailable part")}</strong></a>{part?.description && <CopyValueButton value={part.description} label="Copy part description"/>}</div>
          <div className="value-with-copy"><a href={`/parts/${item.partId}`}><small>{part?.manufacturer_part_number || "No manufacturer part number"}</small></a>{part?.manufacturer_part_number && <CopyValueButton value={part.manufacturer_part_number} label="Copy manufacturer part number"/>}</div>
          </div>
        </div>
        <span><strong>{supplier?.supplier?.name ?? "—"}</strong><small>{supplier?.supplier_part_number ?? "No supplier part number"}</small></span>
        <BomQuantity partId={item.partId} quantity={item.quantity} description={part?.description ?? "part"} disabled={!!exporting}/>
        <label>Line notes<input value={item.notes} placeholder="Optional notes" disabled={!!exporting} onChange={(event) => updateBomItem(item.partId, { notes: event.target.value })}/></label>
        <button type="button" className="button danger compact" disabled={!!exporting} onClick={() => removeFromBom(item.partId)}>Remove</button>
      </article>; })}
    </section>}
  </main>}</AppShell>;
}
