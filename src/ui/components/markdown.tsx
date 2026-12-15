import type { ReactNode } from "react";

/**
 * Renderizador de Markdown mínimo (sin dependencias) para la documentación del proyecto.
 * Soporta: títulos (#, ##, ###), párrafos, listas (- y 1.), tablas, bloques ``` , ---, > cita,
 * y en línea **negrita**, *cursiva*, `código` y [enlaces](url). Genera elementos React (sin HTML crudo).
 */

const HEADINGS = {
  h1: "mb-3 text-2xl font-semibold tracking-tight",
  h2: "mt-7 mb-2.5 text-xl font-semibold",
  h3: "mt-5 mb-2 font-semibold",
} as const;
const BULLETS = "my-2 list-disc pl-7";

/** Enlaces internos del documento ([texto](archivo.md)) no existen en la app: se muestran como texto. */
const isExternal = (href: string) => /^https?:\/\//.test(href);

function inline(text: string, key = "i"): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*([^*]+)\*\*)|(`([^`]+)`)|(\[([^\]]+)\]\(([^)]+)\))|(\*([^*\s][^*]*)\*)/g;
  let last = 0;
  let n = 0;
  for (const m of text.matchAll(re)) {
    const idx = m.index!;
    if (idx > last) out.push(text.slice(last, idx));
    const k = `${key}-${n++}`;
    if (m[1]) out.push(<strong key={k}>{inline(m[2], k)}</strong>);
    else if (m[3]) out.push(<code key={k}>{m[4]}</code>);
    else if (m[5])
      out.push(isExternal(m[7])
        ? <a key={k} href={m[7]} target="_blank" rel="noreferrer">{inline(m[6], k)}</a>
        : <span key={k}>{inline(m[6], k)}</span>);
    else if (m[8]) out.push(<em key={k}>{inline(m[9], k)}</em>);
    last = idx + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const cells = (row: string) => row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "");

export function Markdown({ source }: Readonly<{ source: string }>) {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let k = 0;

  while (i < lines.length) {
    const line = lines[i];
    const key = `b${k++}`;

    if (!line.trim()) { i++; continue; }

    // Bloque de código
    if (line.startsWith("```")) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) body.push(lines[i++]);
      i++;
      blocks.push(<pre key={key} className="my-3 overflow-auto rounded-panel bg-soft p-4 text-[13px] leading-snug"><code className="p-0 text-[13px]">{body.join("\n")}</code></pre>);
      continue;
    }

    // Títulos
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    if (h) {
      const Tag = (["h1", "h2", "h3"] as const)[h[1].length - 1];
      blocks.push(<Tag key={key} id={slug(h[2])} className={HEADINGS[Tag]}>{inline(h[2], key)}</Tag>);
      i++;
      continue;
    }

    if (/^-{3,}\s*$/.test(line)) { blocks.push(<hr key={key} className="my-6 border-line" />); i++; continue; }

    // Tabla: fila de encabezado + fila |---|
    if (line.trim().startsWith("|") && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1] ?? "")) {
      const head = cells(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) rows.push(cells(lines[i++]));
      blocks.push(
        <div key={key} className="my-3 overflow-x-auto rounded-panel border border-line">
          <table className="w-full text-left">
            <thead><tr>{head.map((c, j) => <th key={j} className="bg-soft px-3 py-2 text-[13px] font-medium text-muted">{inline(c, `${key}h${j}`)}</th>)}</tr></thead>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri}>{r.map((c, j) => <td key={j} className="border-t border-line px-3 py-2 align-top">{inline(c, `${key}r${ri}c${j}`)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // Listas (con sub-elementos indentados)
    const li = /^(\s*)(-|\d+\.)\s+(.*)$/;
    if (li.test(line)) {
      const ordered = /^\s*\d+\./.test(line);
      const items: { text: string; sub: string[] }[] = [];
      while (i < lines.length && (li.test(lines[i]) || /^\s{2,}\S/.test(lines[i]))) {
        const m = li.exec(lines[i]);
        if (m && m[1].length === 0) items.push({ text: m[3], sub: [] });
        else if (items.length) {
          const sm = li.exec(lines[i]);
          if (sm) items.at(-1)!.sub.push(sm[3]);
          else items.at(-1)!.text += ` ${lines[i].trim()}`;
        }
        i++;
      }
      const List = ordered ? "ol" : "ul";
      blocks.push(
        <List key={key} className={ordered ? "my-2 list-decimal pl-7" : BULLETS}>
          {items.map((it, j) => (
            <li key={j}>
              {inline(it.text, `${key}l${j}`)}
              {!!it.sub.length && <ul className={BULLETS}>{it.sub.map((s, si) => <li key={si}>{inline(s, `${key}l${j}s${si}`)}</li>)}</ul>}
            </li>
          ))}
        </List>,
      );
      continue;
    }

    // Cita
    if (line.startsWith(">")) {
      const body: string[] = [];
      while (i < lines.length && lines[i].startsWith(">")) body.push(lines[i++].replace(/^>\s?/, ""));
      blocks.push(<blockquote key={key} className="my-3 border-l-3 border-brand px-4 py-1 text-muted">{inline(body.join(" "), key)}</blockquote>);
      continue;
    }

    // Párrafo: líneas seguidas hasta una vacía u otro bloque
    const para: string[] = [];
    while (
      i < lines.length && lines[i].trim() &&
      !/^(#{1,3}\s|```|>|-{3,}\s*$|\s*(-|\d+\.)\s)/.test(lines[i]) && !lines[i].trim().startsWith("|")
    ) para.push(lines[i++].trim());
    if (!para.length) { para.push(line.trim()); i++; }
    blocks.push(<p key={key} className="my-2">{inline(para.join(" "), key)}</p>);
  }

  return <div className="max-w-4xl leading-relaxed">{blocks}</div>;
}
