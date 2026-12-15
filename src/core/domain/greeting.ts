const NOON = 12;
const EVENING = 19;

/** Saludo según la hora (0–23). */
export function greeting(hour: number): string {
  if (hour < NOON) return "Buenos días";
  return hour < EVENING ? "Buenas tardes" : "Buenas noches";
}
