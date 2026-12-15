import { expect, it } from "vitest";
import { greeting } from "../../src/core/domain/greeting";
import { nextMeeting, type Meeting } from "../../src/core/domain/meeting";

it.each([[8, "Buenos días"], [12, "Buenas tardes"], [18, "Buenas tardes"], [19, "Buenas noches"]])(
  "a las %i h saluda con %s", (hour, text) => expect(greeting(hour)).toBe(text));

it("la próxima reunión es la primera que no ha empezado", () => {
  const meeting = (id: string, start: string): Meeting =>
    ({ id, title: id, start: `2026-12-15T${start}:00Z`, end: "2026-12-15T23:00:00Z", hours: 1 });
  const meetings = [meeting("todo el día", "08:00"), meeting("tarde", "16:00"), meeting("pronto", "11:00")];
  expect(nextMeeting(meetings, new Date("2026-12-15T10:00:00Z"))?.id).toBe("pronto");
  expect(nextMeeting(meetings, new Date("2026-12-15T17:00:00Z"))).toBeUndefined();
});
