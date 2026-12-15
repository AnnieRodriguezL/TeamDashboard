import { describe, expect, it } from "vitest";
import { appendEntry, bugEntry, dailyTitle, groupsDay, readDailyReport } from "../../src/core/domain/daily-task";
import { summarizeDay } from "../../src/core/domain/day-summary";
import { textToLinkedHtml } from "../../src/core/domain/rich-text";
import { naming, urlOf, workItem } from "../support/fixtures";

const bug = { id: 34, url: urlOf(34), title: 'Error <b> & "comillas"' };
const entry = bugEntry(bug, { id: 56, url: urlOf(56) });

describe("título de la tarea diaria", () => {
  it.each([["2026-11-03", "Actividades_03_Noviembre_Ana_Diaz"], ["2026-09-30", "Actividades_30_Septiembre_Ana_Diaz"]])(
    "%s → %s", (date, title) => expect(dailyTitle(date, naming)).toBe(title));
});

describe("tareas que agrupan varios días", () => {
  const grouped = "Actividades_10_11_Diciembre_Ana_Diaz";
  it("reconoce los días incluidos", () => expect(groupsDay(grouped, "2026-12-11", naming)).toBe(true));
  it("descarta los demás días", () => expect(groupsDay(grouped, "2026-12-12", naming)).toBe(false));
  it("no confunde la tarea de un solo día", () =>
    expect(groupsDay("Actividades_11_Diciembre_Ana_Diaz", "2026-12-11", naming)).toBe(false));
});

describe("descripción de la tarea diaria", () => {
  it("no repite un bug ya anotado", () => {
    const once = appendEntry("<div>14/12/2026</div>", entry);
    expect(appendEntry(once, entry)).toBe(once);
  });

  it("reconoce lo anotado aunque hayan renombrado el proyecto, sin confundir ids parecidos", () => {
    const before = '<div><a href="https://host/viejo/_workitems/edit/34">Bug 34</a> - x</div>';
    expect(appendEntry(before, entry)).toBe(before);
    expect(appendEntry(before.replaceAll("34", "134"), entry)).toContain(entry.html);
  });

  it("lee los bugs que anotó la app", () => {
    const report = readDailyReport(workItem({ description: entry.html }), urlOf);
    expect(report.bugs).toEqual([{ ...bug, taskId: 56 }]);
  });

  it("resume reuniones, bugs y lo escrito a mano", () => {
    const daily = readDailyReport(workItem({ description: `<div>14/12/2026</div>${entry.html}<div>Apoyo al equipo</div>` }), urlOf);
    const meeting = { id: "m", title: "Daily", start: "09:30", end: "10:00", hours: 0.5 };
    expect(summarizeDay("2026-12-14", [meeting], daily, (time) => time)).toBe([
      "14/12/2026", "", "Reuniones:", "- 09:30 – 10:00 Daily", "", "Bugs trabajados:", `- Bug 34 - ${bug.title}`,
      "", "Otras actividades:", "- Apoyo al equipo",
    ].join("\n"));
  });

  describe("al volver a reportar un día ya registrado", () => {
    const time = (iso: string) => `${iso} a. m.`;
    const meetings = [
      { id: "a", title: "Daily  Técnico - FIC’s", start: "09:30", end: "10:00", hours: 0.5 },
      { id: "b", title: "💙 ¡Pausas Activas! 🧘‍♀️", start: "11:00", end: "11:15", hours: 0.25 },
    ];
    const first = summarizeDay("2026-12-14", meetings, readDailyReport(
      workItem({ description: `${entry.html}<div>Apoyo al equipo</div>` }), urlOf), time);
    /** Como lo devuelve Azure: con los emojis en código. */
    const stored = (text: string) => readDailyReport(workItem({
      description: textToLinkedHtml(text, "", urlOf).replaceAll("💙", "&#128153;").replaceAll("🧘", "&#129496;"),
    }), urlOf);

    it("propone el mismo texto, sin repetir nada", () =>
      expect(summarizeDay("2026-12-14", meetings, stored(first), time)).toBe(first));

    it("limpia un texto que ya quedó repetido", () => {
      const repeated = `${first}\n- Reuniones:\n- 09:30 a. m. – 10:00 a. m. Daily Técnico - FIC’s\n- Bugs trabajados:\n- Bug 34 - ${bug.title}`;
      expect(summarizeDay("2026-12-14", meetings, stored(repeated), time)).toBe(first);
    });

    it("conserva las reuniones guardadas si Calendar no responde", () =>
      expect(summarizeDay("2026-12-14", [], stored(first), time)).toBe(first.replace("Daily  Técnico", "Daily Técnico")));

    it("conserva lo que se agregó a mano dentro de una sección", () => {
      const edited = first.replace("- 11:00", "- Reunión con el cliente\n- 11:00");
      expect(summarizeDay("2026-12-14", meetings, stored(edited), time)).toContain("- Reunión con el cliente");
    });
  });
});
