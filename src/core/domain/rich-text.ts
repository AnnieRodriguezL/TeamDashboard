import { escapeHtml } from "./text";
import type { WorkItemUrl } from "./work-item";

/** Conversión entre texto plano y el HTML de las descripciones de Azure. */

const ENTITIES: Record<string, string> = {
  "&nbsp;": " ", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&amp;": "&",
};
/** Azure guarda los emojis como código: "&#128153;" → 💙 */
const decodeEntities = (html: string) =>
  html.replace(/&(?:nbsp|lt|gt|quot|amp|#(\d{1,6}));/g, (entity, code?: string) =>
    ENTITIES[entity] ?? (code ? String.fromCodePoint(Number(code)) : entity));

/** HTML → líneas de texto (div, br, li y p son saltos de línea). */
export function htmlToLines(html: string): string[] {
  const text = html
    .replace(/<\s*(br|\/div|\/p|\/li|\/h\d)[^>]*>/gi, "\n")
    .replace(/<li[^>]*>/gi, "\n- ")
    .replace(/<[^>]+>/g, "");
  return decodeEntities(text).split("\n").map((line) => line.replace(/\s+/g, " ").trim()).filter(Boolean);
}

/** Enlaces que ya existen en un HTML: texto ("pr 12", "#56") → dirección. */
function linksIn(html: string): Map<string, string> {
  const links = new Map<string, string>();
  for (const [, href, content] of html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const text = htmlToLines(content).join(" ").toLowerCase();
    if (text) links.set(text, decodeEntities(href));
  }
  return links;
}

export const anchor = (href: string, text: string): string => `<a href="${escapeHtml(href)}">${escapeHtml(text)}</a>`;

/** URLs sueltas, "PR 12", "Bug 34", "HU 5", "Tarea #56" y "#56". */
const REFERENCE =
  /(?<url>https?:\/\/[^\s<>"]*[^\s<>".,;:)\]])|\b(?<kind>PR|Bug|HU|Historia|Tarea|Task)\s*#?\s*(?<id>\d+)\b|(?<=^|[^\w&])#(?<bare>\d+)\b/gi;

function linkifyLine(line: string, known: Map<string, string>, urlOf: WorkItemUrl): string {
  let html = "";
  let position = 0;
  for (const match of line.matchAll(REFERENCE)) {
    const { url, kind, id, bare } = match.groups ?? {};
    const text = match[0];
    let href: string | undefined = url;
    if (kind) {
      const label = kind.toLowerCase();
      // La dirección de un PR depende de su repositorio: solo se enlaza si ya se conoce.
      href = known.get(`${label} ${id}`) ?? known.get(`${label} #${id}`) ?? (label === "pr" ? undefined : urlOf(Number(id)));
    } else if (bare) {
      href = known.get(text) ?? urlOf(Number(bare));
    }
    html += escapeHtml(line.slice(position, match.index)) + (href ? anchor(href, text) : escapeHtml(text));
    position = match.index + text.length;
  }
  return html + escapeHtml(line.slice(position));
}

/**
 * Texto plano → HTML, conservando cada línea (también las vacías) y enlazando bugs, HUs, tareas, PRs y URLs.
 * `previousHtml` aporta los enlaces que ya se conocían.
 */
export function textToLinkedHtml(text: string, previousHtml: string, urlOf: WorkItemUrl): string {
  const known = linksIn(previousHtml);
  return text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => {
      if (!line.trim()) return "<div><br></div>";
      const content = line.trimStart();
      const indent = "&nbsp;".repeat(line.length - content.length);
      return `<div>${indent}${linkifyLine(content, known, urlOf)}</div>`;
    })
    .join("");
}

/** Texto plano → HTML sin enlaces. */
export const textToHtml = (text: string): string => escapeHtml(text).replace(/\r\n?|\n/g, "<br>");
