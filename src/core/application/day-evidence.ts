import type { IsoDate } from "../domain/calendar-date";
import { assertImages, type ImageFile, type StoredImage } from "../domain/evidence";
import type { EvidenceStore } from "../ports/evidence-store";

/** Imágenes que se van juntando durante el día para la tarea diaria. */
export class DayEvidence {
  constructor(private readonly store: EvidenceStore, private readonly maxFileMb: number) {}

  list(date: IsoDate): Promise<StoredImage[]> {
    return this.store.list(date);
  }

  read(date: IsoDate, name: string): Promise<ImageFile> {
    return this.store.read(date, name);
  }

  async add(date: IsoDate, files: readonly ImageFile[]): Promise<StoredImage[]> {
    assertImages(files, this.maxFileMb);
    for (const file of files) await this.store.add(date, file);
    return this.store.list(date);
  }

  async remove(date: IsoDate, name: string): Promise<StoredImage[]> {
    await this.store.remove(date, name);
    return this.store.list(date);
  }
}
