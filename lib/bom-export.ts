export type BomPhoto = { data: string; width: number; height: number };
export type BomExportRow = {
  quantity: number;
  description: string;
  manufacturerPartNumber: string;
  supplier: string;
  supplierPartNumber: string;
  supplyType: string;
  machines: string;
  notes: string;
  imagePath?: string;
};
export type PreparedBomRow = BomExportRow & { photo?: BomPhoto };

/** Validate and freeze the list before asynchronous photo downloads start. */
export async function prepareBomExport(rows: BomExportRow[], loadPhoto: (path: string) => Promise<BomPhoto>): Promise<PreparedBomRow[]> {
  if (!rows.length) throw new Error("Add parts to the BOM before exporting.");
  const snapshot = rows.map(row => ({ ...row }));
  for (const row of snapshot) {
    if (!Number.isSafeInteger(row.quantity) || row.quantity < 1) throw new Error("Each quantity must be a whole number of at least 1.");
    if (Object.values(row).some(value => typeof value === "string" && value.length > 32000)) throw new Error("A BOM field is too long to export. Shorten the notes and try again.");
  }
  const result: PreparedBomRow[] = [];
  let imageBytes = 0;
  // Sequential decoding keeps memory bounded on mobile. Do not download photos again for duplicates.
  const photos = new Map<string, BomPhoto>();
  for (const row of snapshot) {
    let photo: BomPhoto | undefined;
    if (row.imagePath) {
      photo = photos.get(row.imagePath);
      if (!photo) {
        photo = await loadPhoto(row.imagePath);
        if (!photo.data.startsWith("data:image/jpeg;base64,") || !Number.isFinite(photo.width) || !Number.isFinite(photo.height) || photo.width <= 0 || photo.height <= 0) throw new Error("A BOM picture could not be prepared. Please retry.");
        imageBytes += photo.data.length;
        if (imageBytes > 50 * 1024 * 1024) throw new Error("This picture BOM is too large. Export a smaller selection of parts.");
        photos.set(row.imagePath, photo);
      }
    }
    result.push({ ...row, photo });
  }
  return result;
}

/** Preserve the entire photo, including portrait and unusually wide images. */
export async function prepareBomPhoto(blob: Blob): Promise<BomPhoto> {
  if (blob.size > 20 * 1024 * 1024) throw new Error("A BOM picture is too large to export.");
  const bitmap = await createImageBitmap(blob);
  try {
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not prepare a BOM picture. Please retry.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return { data: canvas.toDataURL("image/jpeg", 0.9), width: canvas.width, height: canvas.height };
  } finally { bitmap.close(); }
}

export function fitBomPhoto(photo: Pick<BomPhoto, "width" | "height">, width: number, height: number) {
  const scale = Math.min(width / photo.width, height / photo.height);
  return { width: photo.width * scale, height: photo.height * scale };
}

export function bomFilename(extension: "xlsx" | "pdf" | "csv", now = new Date()) {
  const date = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
  return `PartsDB-BOM-${date}.${extension}`;
}

export function downloadBom(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = name;
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
