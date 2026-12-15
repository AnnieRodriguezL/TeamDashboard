import { AppError } from "../domain/errors";
import type { DocumentLibrary } from "../ports/documents";

export class GetDocument {
  constructor(private readonly library: DocumentLibrary) {}

  async execute(id: string): Promise<string> {
    const text = await this.library.read(id);
    if (text === undefined) throw new AppError("not-found", "Documento no encontrado");
    return text;
  }
}
