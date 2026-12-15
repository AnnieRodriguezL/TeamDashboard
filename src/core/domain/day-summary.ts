import { formatDate, type IsoDate } from "./calendar-date";
import type { DailyReport } from "./daily-task";
import type { Meeting } from "./meeting";
import { searchable } from "./text";

const SECTIONS = { meetings: "Reuniones:", bugs: "Bugs trabajados:", others: "Otras actividades:" } as const;
type Section = keyof typeof SECTIONS;
type Sections = Record<Section, string[]>;

const withoutBullet = (line: string) => line.replace(/^(?:-\s+)+/, "").trim();

/** Para reconocer la misma línea aunque cambien espacios, tildes, signos o emojis. */
const keyOf = (line: string) => searchable(line.replace(/&#\w+;/g, "")).replace(/[^\p{L}\p{N}]/gu, "");

const sectionTitled = (line: string) =>
  (Object.keys(SECTIONS) as Section[]).find((section) => keyOf(SECTIONS[section]) === keyOf(line));

const BUG_LINE = /^Bug (\d+) - /;

/**
 * Lo que la tarea diaria tiene además de las reuniones y los bugs ya conocidos. Al registrar, la app guarda
 * ahí el reporte completo: sin este paso, al volver a reportar el día se repetiría todo en "Otras actividades".
 */
function additionalLines(date: IsoDate, meetingLines: readonly string[], daily: DailyReport | null): Sections {
  const result: Sections = { meetings: [], bugs: [], others: [] };
  const known = new Set([formatDate(date), ...meetingLines].map(keyOf));
  const bugIds = new Set(daily?.bugs.map(({ id }) => id));
  let section: Section = "others";

  for (const line of (daily?.lines ?? []).map(withoutBullet)) {
    const title = sectionTitled(line);
    if (title) {
      section = title;
      continue;
    }
    const key = keyOf(line);
    const bugId = BUG_LINE.exec(line)?.[1];
    if (!line || (key && known.has(key)) || (bugId && bugIds.has(Number(bugId)))) continue;
    if (key) known.add(key);
    result[section].push(line);
  }
  return result;
}

/** Texto a reportar: reuniones + bugs de la tarea diaria + lo escrito a mano, cada cosa una sola vez. */
export function summarizeDay(
  date: IsoDate,
  meetings: readonly Meeting[],
  daily: DailyReport | null,
  formatTime: (iso: string) => string,
): string {
  const meetingLines = meetings.map((m) => `${formatTime(m.start)} – ${formatTime(m.end)} ${m.title}`);
  const bugLines = (daily?.bugs ?? []).map((bug) => `Bug ${bug.id} - ${bug.title}`);
  const additional = additionalLines(date, meetingLines, daily);
  const content: Sections = {
    meetings: [...meetingLines, ...additional.meetings],
    bugs: [...bugLines, ...additional.bugs],
    others: additional.others,
  };
  return [
    formatDate(date),
    ...(Object.keys(SECTIONS) as Section[]).flatMap((section) =>
      content[section].length ? ["", SECTIONS[section], ...content[section].map((line) => `- ${line}`)] : []),
  ].join("\n");
}
