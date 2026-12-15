import fs from "node:fs/promises";
import path from "node:path";
import { isIsoDate, type IsoDate } from "../../core/domain/calendar-date";
import { validationError } from "../../core/domain/errors";
import type { ImageFile, StoredImage } from "../../core/domain/evidence";
import type { Clock } from "../../core/ports/clock";
import type { EvidenceStore } from "../../core/ports/evidence-store";

const FOLDER = "evidencias";
const DEFAULT_EXTENSION = ".png";
const DEFAULT_NAME = "imagen";
const MAX_NAME_LENGTH = 60;

const IMAGE_TYPES: Record<string, string> = {
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif",
  ".webp": "image/webp", ".bmp": "image/bmp", ".svg": "image/svg+xml",
};

const extensionOf = (name: string) => path.extname(name).toLowerCase();

/** Imágenes del día en disco, una carpeta por fecha. */
export class FileEvidenceStore implements EvidenceStore {
  private readonly root: string;

  constructor(dataDir: string, private readonly clock: Clock) {
    this.root = path.join(dataDir, FOLDER);
  }

  async list(date: IsoDate): Promise<StoredImage[]> {
    const folder = this.folderOf(date);
    const names = await fs.readdir(folder).catch(() => [] as string[]); // sin carpeta = sin imágenes
    const images = await Promise.all(names.filter((name) => IMAGE_TYPES[extensionOf(name)]).map(async (name) => {
      const { size, mtime } = await fs.stat(path.join(folder, name));
      return { name, size, added: mtime.toISOString() };
    }));
    return images.sort((a, b) => a.added.localeCompare(b.added));
  }

  /** El nombre lleva la hora para no reemplazar otra imagen que se llame igual. */
  async add(date: IsoDate, file: ImageFile): Promise<void> {
    const folder = this.folderOf(date);
    await fs.mkdir(folder, { recursive: true });
    const extension = IMAGE_TYPES[extensionOf(file.name)] ? extensionOf(file.name) : DEFAULT_EXTENSION;
    const stem = path.parse(file.name).name.replace(/[^\w.-]+/g, "_").slice(0, MAX_NAME_LENGTH) || DEFAULT_NAME;
    await fs.writeFile(path.join(folder, `${this.clock.now().getTime()}-${stem}${extension}`), file.data);
  }

  async read(date: IsoDate, name: string): Promise<ImageFile> {
    const file = this.fileOf(date, name);
    return { name, type: IMAGE_TYPES[extensionOf(name)] ?? "application/octet-stream", data: await fs.readFile(file) };
  }

  async readAll(date: IsoDate): Promise<ImageFile[]> {
    const images = await this.list(date);
    return Promise.all(images.map(async ({ name }) => ({ ...(await this.read(date, name)), name: name.replace(/^\d+-/, "") })));
  }

  async remove(date: IsoDate, name: string): Promise<void> {
    await fs.rm(this.fileOf(date, name), { force: true });
  }

  async clear(date: IsoDate): Promise<void> {
    await fs.rm(this.folderOf(date), { recursive: true, force: true });
  }

  private folderOf(date: IsoDate): string {
    if (!isIsoDate(date)) throw validationError(`Fecha inválida: ${date}`);
    return path.join(this.root, date);
  }

  /** Solo nombres simples: impide leer o borrar fuera de la carpeta del día. */
  private fileOf(date: IsoDate, name: string): string {
    if (!name || name.startsWith(".") || /[\\/]/.test(name)) throw validationError(`Nombre de archivo inválido: ${name}`);
    return path.join(this.folderOf(date), name);
  }
}
