export interface DocumentLibrary {
  /** Texto Markdown del documento; undefined si el id no existe. */
  read(id: string): Promise<string | undefined>;
}
