import { formatDate, monthName, type IsoDate } from "./calendar-date";
import type { PullRequest } from "./pull-request";
import { anchor, htmlToLines } from "./rich-text";
import { escapeHtml } from "./text";
import type { WorkItem, WorkItemUrl } from "./work-item";

/**
 * Tarea diaria: una Task por día ("Actividades_23_Noviembre_Nombre_Apellido") donde se anota lo trabajado.
 */
export type DailyTaskNaming = {
  prefix: string;
  /** Nombre de la persona: Nombre_Apellido. */
  suffix: string;
  /** Idioma del nombre del mes. */
  locale: string;
};

export type DailyBug = { id: number; title: string; url: string; taskId?: number };

export type DailyReport = {
  id: number;
  url: string;
  title: string;
  state: string;
  hours: number | null;
  bugs: DailyBug[];
  /** Toda la descripción en texto plano, incluido lo escrito a mano. */
  lines: string[];
};

/** Resultado de anotar algo en la tarea diaria. */
export type DailyTaskRef = { id: number; url: string; created: boolean };

const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/** Final del título, común a todas las tareas del mes: "_Noviembre_Nombre_Apellido". */
export const dailyTitleEnding = (date: IsoDate, naming: DailyTaskNaming): string =>
  `_${capitalize(monthName(date, naming.locale))}_${naming.suffix}`;

export const dailyTitle = (date: IsoDate, naming: DailyTaskNaming): string =>
  `${naming.prefix}_${date.slice(8, 10)}${dailyTitleEnding(date, naming)}`;

/** ¿Es una tarea hecha a mano que agrupa varios días ("Actividades_10_11_Diciembre_…") e incluye esta fecha? */
export function groupsDay(title: string, date: IsoDate, naming: DailyTaskNaming): boolean {
  const start = `${naming.prefix}_`;
  const ending = dailyTitleEnding(date, naming);
  if (!title.startsWith(start) || !title.endsWith(ending)) return false;
  const days = title.slice(start.length, -ending.length).split("_").map(Number);
  return days.length > 1 && days.includes(Number(date.slice(8, 10)));
}

export const initialDescription = (date: IsoDate): string => `<div><b>${formatDate(date)}</b></div>`;

/** Línea de la descripción. `url` identifica lo anotado y evita repetirlo. */
export type DailyEntry = { url: string; html: string };

const entry = (url: string, label: string, title: string, task: { id: number; url: string }): DailyEntry => ({
  url,
  html: `<div>${anchor(url, label)} - ${escapeHtml(title)} · Tarea ${anchor(task.url, `#${task.id}`)}</div>`,
});

export const bugEntry = (bug: { id: number; url: string; title: string }, task: { id: number; url: string }): DailyEntry =>
  entry(bug.url, `Bug ${bug.id}`, bug.title, task);

export const pullRequestEntry = (pr: Pick<PullRequest, "id" | "url" | "title">, task: { id: number; url: string }): DailyEntry =>
  entry(pr.url, `PR ${pr.id}`, pr.title, task);

/** Tipo e id al final de la URL ("pullrequest/7"): no cambia aunque renombren el proyecto o el repositorio. */
const resourceOf = (url: string): string => url.split("/").slice(-2).join("/");

export const appendEntry = (description: string, { url, html }: DailyEntry): string =>
  description.includes(`/${resourceOf(url)}"`) ? description : description + html;

const BUG_ENTRY =
  /_workitems\/edit\/(\d+)"[^>]*>\s*Bug \1\s*<\/a>\s*-\s*([^<]*?)\s*(?:·\s*Tarea\s*<a[^>]*>#(\d+)<\/a>)?\s*<\/div>/g;

export function readDailyReport(task: WorkItem, urlOf: WorkItemUrl): DailyReport {
  const bugs = [...task.description.matchAll(BUG_ENTRY)].map(([, id, title, taskId]) => ({
    id: Number(id),
    title: htmlToLines(title).join(" ").replace(/\s*·\s*$/, ""),
    url: urlOf(Number(id)),
    taskId: taskId ? Number(taskId) : undefined,
  }));
  return {
    id: task.id, url: task.url, title: task.title, state: task.state, hours: task.completedWork,
    bugs: bugs.filter((bug, index) => bugs.findIndex(({ id }) => id === bug.id) === index), // una vez cada uno
    lines: htmlToLines(task.description),
  };
}
