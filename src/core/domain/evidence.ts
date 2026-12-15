import { formatDate, type IsoDate } from "./calendar-date";
import { validationError } from "./errors";
import { escapeHtml } from "./text";

export type ImageFile = { name: string; type: string; data: Uint8Array };
export type StoredImage = { name: string; size: number; added: string };
export type UploadedImage = { name: string; url: string };
export type EvidenceTarget = { id: number; heading: string };
export type EvidenceResult = { id: number; url: string; error?: string };

export const EVIDENCE_HEADING = "Evidencias de prueba";
const BYTES_PER_MB = 1024 * 1024;

export const dayEvidenceHeading = (date: IsoDate): string => `${EVIDENCE_HEADING} · ${formatDate(date)}`;

export function assertImages(files: readonly ImageFile[], maxFileMb: number): void {
  for (const file of files) {
    if (!file.type.startsWith("image/")) throw validationError(`${file.name} no es una imagen`);
    if (file.data.byteLength > maxFileMb * BYTES_PER_MB) throw validationError(`${file.name} pesa más de ${maxFileMb} MB`);
  }
}

/** Comentario de la Discusión con las imágenes ya subidas. */
export function evidenceComment(heading: string, images: readonly UploadedImage[]): string {
  const pictures = images
    .map(({ name, url }) =>
      `<div><img src="${url}?fileName=${encodeURIComponent(name)}" alt="${escapeHtml(name)}" style="max-width:100%"></div>`)
    .join("");
  return `<div><b>${escapeHtml(heading)}</b></div>${pictures}`;
}
