import { getBlob, putBlob } from "./db";
import { uid } from "./ids";
import type { JournalAttachment } from "../types";

const urlCache = new Map<string, string>();

export async function storeFile(file: File | Blob, name: string, mime?: string): Promise<JournalAttachment> {
  const id = uid("blob");
  const type = mime || (file instanceof File ? file.type : file.type) || "application/octet-stream";
  await putBlob({ id, mime: type, name, blob: file });
  const kind: JournalAttachment["kind"] = type.startsWith("image/")
    ? "image"
    : type.startsWith("audio/")
      ? "audio"
      : "file";
  return { id: uid("att"), name, mime: type, blobId: id, kind };
}

export async function urlForBlob(blobId: string): Promise<string> {
  const cached = urlCache.get(blobId);
  if (cached) return cached;
  const record = await getBlob(blobId);
  if (!record) return "";
  const url = URL.createObjectURL(record.blob);
  urlCache.set(blobId, url);
  return url;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function assetUrl(path: string): string {
  if (!path) return "";
  if (path.startsWith("blob:") || path.startsWith("http") || path.startsWith("data:")) return path;
  return `./${path.replace(/^\.\//, "")}`;
}
