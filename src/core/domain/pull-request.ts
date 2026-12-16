import { normalize } from "./text";

export type LinkedItem = { id: number; title: string; type: string; state: string };

/** Títulos de las secciones de la plantilla de PR. */
export type PullRequestTemplate = { changes: string; tests: string };

export type PullRequest = {
  id: number;
  title: string;
  url: string;
  /** Descripción en Markdown. */
  description: string;
  /** Identificador con el que Azure enlaza un work item al PR. */
  artifactUrl: string;
  workItemIds: number[];
};

const EMPTY_SECTION = "-";

/** Sin emojis ni signos: "## 🧩 Descripción" → "descripcion". */
const plain = (line: string) => normalize(line).replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
const isTitle = (line: string) => /^\s*#{1,6}\s/.test(line) || /^\s*(\*\*|__)[^*_]+(\*\*|__)\s*:?\s*$/.test(line);

/** Texto de una sección ("## Testing", "**Testing:** …"). Ignora los comentarios HTML. Vacío si no está. */
export function readSection(markdown: string, name: string, template: PullRequestTemplate): string {
  const lines = markdown.replace(/\r/g, "").replace(/<!--[\s\S]*?-->/g, "").split("\n");
  const names = Object.values(template).map(normalize);
  const isHeading = (line: string) => isTitle(line) || names.some((other) => plain(line).startsWith(other));
  const start = lines.findIndex((line) => plain(line).startsWith(normalize(name)));
  if (start < 0) return "";

  const first = lines[start];
  // Texto en la misma línea del título: "**Testing:** se probó…"
  const inline = first.includes(":") && !isTitle(first) ? first.replace(/^.*?:\s*(\*\*|__)?\s*/, "").trim() : "";
  const rest = lines.slice(start + 1);
  const end = rest.findIndex(isHeading);
  const body = end < 0 ? rest : rest.slice(0, end);
  return [inline, ...body].flatMap(checkedOnly).join("\n").replace(/\*\*|__/g, "").trim();
}

/** De un checklist solo quedan las casillas marcadas: "- [x] Probado" → "- Probado"; "- [ ] …" se omite. */
const checkedOnly = (line: string): string[] => {
  const box = /^(\s*[-*+]\s+)\[([ xX])\]\s*(.*)$/.exec(line);
  if (!box) return [line];
  return box[2] === " " ? [] : [`${box[1]}${box[3]}`];
};

/** Descripción sugerida para la tarea que documenta el PR. */
export const describePullRequest = (
  pr: Pick<PullRequest, "id" | "title" | "url">,
  sections: PullRequestTemplate,
  template: PullRequestTemplate,
): string =>
  [
    `PR #${pr.id}: ${pr.title}`, pr.url,
    "", `${template.changes}:`, sections.changes || EMPTY_SECTION,
    "", `${template.tests}:`, sections.tests || EMPTY_SECTION,
  ].join("\n");

/** Acepta "252167", "#252167" o el enlace ".../pullrequest/252167". */
export function parsePullRequestId(input: string): number | null {
  const id = /pullrequest\/(\d+)/i.exec(input)?.[1] ?? /^#?(\d+)$/.exec(input.trim())?.[1];
  return id ? Number(id) : null;
}
