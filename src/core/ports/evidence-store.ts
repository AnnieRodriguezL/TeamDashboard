import type { IsoDate } from "../domain/calendar-date";
import type { ImageFile, StoredImage } from "../domain/evidence";

/** Imágenes del día guardadas hasta registrar las horas. */
export interface EvidenceStore {
  list(date: IsoDate): Promise<StoredImage[]>;
  add(date: IsoDate, file: ImageFile): Promise<void>;
  read(date: IsoDate, name: string): Promise<ImageFile>;
  readAll(date: IsoDate): Promise<ImageFile[]>;
  remove(date: IsoDate, name: string): Promise<void>;
  clear(date: IsoDate): Promise<void>;
}
