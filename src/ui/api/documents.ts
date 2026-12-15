import { http } from "./http";

/** Markdown de un documento del proyecto. */
export const fetchDocument = async (id: string): Promise<string> =>
  (await http.get<{ text: string }>("/docs", { params: { doc: id } })).data.text;
