import { escapeHtml } from "../../core/domain/text";

/** Color del tema (app/globals.css). */
const BUTTON_COLOR = "var(--color-brand)";
const BODY_STYLE = "my-3 max-h-44 overflow-auto rounded-panel bg-soft p-3 text-left font-sans text-sm whitespace-pre-wrap";
const TOAST_MS = 3000;
const WIDE = 640;

/** Resultado de una acción: lo que se hizo y lo que falló. Pueden ir los dos. */
export type Outcome = { done?: string[]; problems?: string[] };

const loadSwal = async () => (await import("sweetalert2")).default;

const withLinks = (text: string) =>
  escapeHtml(text).replace(/https?:\/\/[^\s<]+[^\s<.,:;)]/g, (url) => `<a href="${url}" target="_blank" rel="noreferrer">${url}</a>`);

const toHtml = (lines: string[]) => lines.map(withLinks).join("<br>");

/** Un éxito corto sale como aviso pequeño; con enlaces o problemas, como ventana. */
export async function showOutcome({ done = [], problems = [] }: Outcome): Promise<void> {
  if (!done.length && !problems.length) return;
  const Swal = await loadSwal();
  const modal = { confirmButtonText: "Aceptar", confirmButtonColor: BUTTON_COLOR };
  if (done.length && problems.length) {
    await Swal.fire({ ...modal, icon: "warning", title: "Hecho, con un aviso", html: `${toHtml(done)}<hr class="my-3 border-line">${toHtml(problems)}` });
  } else if (problems.length) {
    await Swal.fire({ ...modal, icon: "error", title: "Algo salió mal", html: toHtml(problems) });
  } else if (done.length > 1 || done[0].includes("://")) {
    await Swal.fire({ ...modal, icon: "success", title: "Listo", html: toHtml(done) });
  } else {
    await Swal.fire({
      toast: true, position: "top-end", icon: "success", titleText: done[0],
      showConfirmButton: false, timer: TOAST_MS, timerProgressBar: true,
    });
  }
}

type Confirmation = {
  title: string;
  lines?: string[];
  /** Datos con su nombre: "Fecha: …" */
  details?: [label: string, value: string][];
  /** Texto largo, tal como se va a guardar. */
  body?: string;
  note?: string;
  confirmText: string;
};

/** Pide confirmación antes de escribir en un sistema externo. */
export async function confirmAction({ title, lines = [], details = [], body, note, confirmText }: Confirmation): Promise<boolean> {
  const Swal = await loadSwal();
  const html = [
    ...lines.map(withLinks),
    ...details.map(([label, value]) => `<b>${escapeHtml(label)}:</b> ${withLinks(value)}`),
  ].join("<br>") + (body ? `<pre class="${BODY_STYLE}">${withLinks(body)}</pre>` : "") + (note ? `<small>${escapeHtml(note)}</small>` : "");
  const { isConfirmed } = await Swal.fire({
    icon: "question",
    titleText: title,
    html: details.length ? `<div class="text-left text-sm">${html}</div>` : html,
    width: body ? WIDE : undefined,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: "Cancelar",
    confirmButtonColor: BUTTON_COLOR,
    focusCancel: true,
  });
  return isConfirmed;
}
