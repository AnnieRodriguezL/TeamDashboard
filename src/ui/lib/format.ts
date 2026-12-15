import { formatDate, weekdayName } from "../../core/domain/calendar-date";
import type { Meeting } from "../../core/domain/meeting";

const MS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;

/** "2026-11-23" → "lunes 23/11/2026" */
export const longDate = (date: string, locale: string): string => `${weekdayName(date, locale)} ${formatDate(date)}`;

export const clockTime = (iso: string, locale: string): string =>
  new Date(iso).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });

/** Hora compacta, de 24 horas: "16:00" */
export const shortTime = (iso: string, locale: string): string =>
  new Date(iso).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** Desde la primera hasta la última reunión: "08:30 – 18:00" */
export function meetingsRange(meetings: readonly Meeting[], locale: string): string {
  if (!meetings.length) return "sin reuniones";
  const first = meetings.reduce((earliest, { start }) => (start < earliest ? start : earliest), meetings[0].start);
  const last = meetings.reduce((latest, { end }) => (end > latest ? end : latest), meetings[0].end);
  return `${shortTime(first, locale)} – ${shortTime(last, locale)}`;
}

export const plural = (count: number, one: string, many: string): string => `${count} ${count === 1 ? one : many}`;

/** "2. En Curso" → "En Curso" */
export const stateName = (state: string): string => state.replace(/^\d+\.\s*/, "");

/** "Ana María Díaz" → "AM" */
export const initials = (name: string): string =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0].toUpperCase()).join("");

/** 90 min → "1 h 30 min" */
export function duration(start: string, end: string): string {
  const total = Math.round((Date.parse(end) - Date.parse(start)) / MS_PER_MINUTE);
  const hours = Math.floor(total / MINUTES_PER_HOUR);
  const minutes = total % MINUTES_PER_HOUR;
  return [hours && `${hours} h`, (minutes || !hours) && `${minutes} min`].filter(Boolean).join(" ");
}
