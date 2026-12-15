/** Fecha de calendario en formato AAAA-MM-DD. */
export type IsoDate = string;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_HOUR = 3_600_000;
const QUARTERS_PER_HOUR = 4;
const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;

export type Weekday = (typeof WEEKDAYS)[number];
export type Workday = { hours: number; start: string; end: string };
export type Workweek = Record<Weekday, Workday>;

export const isIsoDate = (value: string): value is IsoDate => ISO_DATE.test(value);

export type DateRange = { from: IsoDate; to: IsoDate };

const HALF_YEAR_DAYS = 180;
const MS_PER_DAY = 86_400_000;

/** Medio año hacia cada lado: un día y mes solo aparecen una vez en ese rango. */
export function halfYearAround(date: IsoDate): DateRange {
  const shift = (days: number) => new Date(noonUtc(date).getTime() + days * MS_PER_DAY).toISOString().slice(0, 10);
  return { from: shift(-HALF_YEAR_DAYS), to: shift(HALF_YEAR_DAYS) };
}

/** "2026-11-23" → "23/11/2026" */
export function formatDate(date: IsoDate): string {
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}

/** Día de calendario de un instante, en la zona horaria dada. */
export const dateIn = (instant: Date, timeZone: string): IsoDate => {
  // en-CA produce AAAA-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(instant);
};

/** Mediodía UTC: evita que la zona horaria cambie el día al formatear. */
const noonUtc = (date: IsoDate) => new Date(`${date}T12:00:00Z`);

/** Desfase de la zona horaria en esa fecha, p. ej. "-05:00". */
function offsetOf(date: IsoDate, timeZone: string): string {
  const name = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longOffset" })
    .formatToParts(noonUtc(date))
    .find((part) => part.type === "timeZoneName")?.value;
  return name?.match(/GMT([+-]\d{2}:\d{2})/)?.[1] ?? "+00:00";
}

export function dayBounds(date: IsoDate, timeZone: string): { start: string; end: string } {
  const offset = offsetOf(date, timeZone);
  return { start: `${date}T00:00:00${offset}`, end: `${date}T23:59:59${offset}` };
}

/** Fecha + hora local ("08:30") → instante ISO en UTC. */
export const atTime = (date: IsoDate, time: string, timeZone: string): string =>
  new Date(`${date}T${time}:00${offsetOf(date, timeZone)}`).toISOString();

export const workdayOf = (date: IsoDate, workweek: Workweek): Workday => workweek[WEEKDAYS[noonUtc(date).getUTCDay()]];

export const monthName = (date: IsoDate, locale: string): string =>
  noonUtc(date).toLocaleDateString(locale, { month: "long", timeZone: "UTC" });

export const weekdayName = (date: IsoDate, locale: string): string =>
  noonUtc(date).toLocaleDateString(locale, { weekday: "long", timeZone: "UTC" });

/** Horas entre dos instantes, redondeadas a cuartos de hora. */
export const hoursBetween = (start: string, end: string): number =>
  Math.round(((Date.parse(end) - Date.parse(start)) / MS_PER_HOUR) * QUARTERS_PER_HOUR) / QUARTERS_PER_HOUR;
