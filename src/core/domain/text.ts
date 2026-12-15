const stripAccents = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "");

/** Para buscar y comparar sin tildes ni mayúsculas. */
export const searchable = (text: string): string => stripAccents(text).toLowerCase();

/** Además quita la numeración inicial: "2. En Curso" equivale a "en curso". */
export const normalize = (text: string): string => searchable(text).trim().replace(/^\d+\s*[.)-]\s*/, "");

export const sameLabel = (a: string, b: string): boolean => normalize(a) === normalize(b);

export const includesLabel = (labels: readonly string[], label: string): boolean =>
  labels.some((candidate) => sameLabel(candidate, label));

export const sameAccount = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

export const escapeHtml = (text: string): string =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
