import { describe, expect, it } from "vitest";
import type { Activity } from "../../src/core/application/get-day";
import { stageOf } from "../../src/ui/components/badges";
import { groupByState } from "../../src/ui/features/activities/group-by-state";

const activity = (id: number, state: string): Activity =>
  ({ id, state, url: "", type: "Bug", title: `Bug ${id}`, changedToday: false, assignedTo: null });

describe("panel de actividades", () => {
  it("agrupa por estado en el orden del proceso", () => {
    const groups = groupByState([activity(1, "2. En Curso"), activity(2, "1. En Planeacion"), activity(3, "2. En Curso")]);
    expect(groups.map(({ state, items }) => [state, items.map(({ id }) => id)])).toEqual([["1. En Planeacion", [2]], ["2. En Curso", [1, 3]]]);
  });

  it.each([["1. En Planeacion", "planning"], ["2. En Curso", "doing"], ["3. Entregado", "delivered"], ["4. Cerrado", "closed"], ["Bloqueado", "other"]])(
    "reconoce la etapa de %s", (state, stage) => expect(stageOf(state)).toBe(stage));
});
