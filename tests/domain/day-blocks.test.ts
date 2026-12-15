import { describe, expect, it } from "vitest";
import { dayBlocks } from "../../src/core/domain/day-blocks";
import type { Meeting } from "../../src/core/domain/meeting";

const meeting = (title: string, start: string, end: string): Meeting =>
  ({ id: `${title}-${start}`, title, start: `2026-12-15T${start}:00Z`, end: `2026-12-15T${end}:00Z`, hours: 0 });

describe("bloques de la jornada", () => {
  it("agrupa las simultáneas y las repetidas, y reconoce la que cubre a otras", () => {
    const blocks = dayBlocks([
      meeting("Pausa activa", "16:00", "16:15"),
      meeting("Transversal", "08:30", "18:00"),
      meeting("Daily A", "09:30", "10:00"),
      meeting("Daily B", "09:30", "10:00"),
      meeting("Pausa activa", "11:00", "11:15"),
    ].sort((a, b) => a.start.localeCompare(b.start)));
    expect(blocks.map(({ kind, titles, slots }) => [kind, titles, slots.length])).toEqual([
      ["continuous", ["Transversal"], 1],
      ["parallel", ["Daily A", "Daily B"], 1],
      ["repeated", ["Pausa activa"], 2],
    ]);
  });

  it("una reunión sin relación con otras queda sola", () =>
    expect(dayBlocks([meeting("Daily", "09:00", "09:30"), meeting("Refinamiento", "10:00", "12:00")]).map(({ kind }) => kind))
      .toEqual(["single", "single"]));

  it("sin reuniones no hay bloques", () => expect(dayBlocks([])).toEqual([]));
});
