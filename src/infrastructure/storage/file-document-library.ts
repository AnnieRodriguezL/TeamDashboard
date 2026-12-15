import fs from "node:fs/promises";
import path from "node:path";
import type { DocumentLibrary } from "../../core/ports/documents";
import type { AppConfig } from "../config/config";

/** Documentos Markdown del proyecto. Solo se leen los de la lista configurada. */
export class FileDocumentLibrary implements DocumentLibrary {
  constructor(private readonly folder: string, private readonly documents: AppConfig["docs"]) {}

  async read(id: string): Promise<string | undefined> {
    const document = this.documents.find((candidate) => candidate.id === id);
    return document && fs.readFile(path.join(this.folder, document.file), "utf8");
  }
}
