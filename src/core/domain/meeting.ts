import { hoursBetween } from "./calendar-date";

export type Meeting = { id: string; title: string; start: string; end: string; hours: number; link?: string };

export type CalendarEvent = { id: string; title: string; start: string; end: string };

/** Acceso al Apps Script del dominio: lo consulta el navegador, que es quien tiene la sesión de Google. */
export type ScriptAccess = { url: string; token: string };

const UNTITLED = "(sin título)";

/** Las reuniones recurrentes comparten id: se distinguen por su hora de inicio. */
export const meetingFromScriptEvent = (event: CalendarEvent): Meeting => ({
  id: `${event.id}-${event.start}`,
  title: event.title || UNTITLED,
  start: event.start,
  end: event.end,
  hours: hoursBetween(event.start, event.end),
});

export const meetingTitle = (title?: string): string => title || UNTITLED;

/** La primera reunión que aún no empieza. */
export const nextMeeting = (meetings: readonly Meeting[], now: Date): Meeting | undefined =>
  meetings
    .filter(({ start }) => Date.parse(start) > now.getTime())
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start))[0];
