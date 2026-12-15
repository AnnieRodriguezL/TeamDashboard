import { describe, expect, it } from "vitest";
import { planQaHandoff } from "../../src/core/domain/qa-handoff";
import { policy, workItem } from "../support/fixtures";

const luis = { name: "Luis", email: "luis@test.co" };

describe("paso a QA de un bug", () => {
  it("lo entrega, cambia las etiquetas y lo asigna a su QA", () => {
    const plan = planQaHandoff(workItem({ tags: ["En Dev", "En Frontend", "FIC"], qaAssignee: luis }), { policy });
    expect(plan.changes).toEqual({ state: "3. Entregado", tags: ["FIC", "En QA"], assignee: "luis@test.co" });
    expect(plan.warnings).toEqual([]);
  });

  it("avisa si no tiene QA Asignado y no cambia la persona", () => {
    const plan = planQaHandoff(workItem(), { policy });
    expect(plan.changes.assignee).toBeUndefined();
    expect(plan.warnings).toHaveLength(1);
  });

  it("ignora la persona elegida para las HUs y la etapa", () => {
    const plan = planQaHandoff(workItem({ stage: "06. En Desarrollo" }), { policy, storyAssignee: luis });
    expect(plan.changes).not.toHaveProperty("assignee");
    expect(plan.changes).not.toHaveProperty("stage");
  });

  it("no cambia nada si ya está en QA", () => {
    const done = workItem({ state: "3. Entregado", tags: ["En QA"], assignedTo: luis, qaAssignee: luis });
    expect(planQaHandoff(done, { policy }).changes).toEqual({});
  });
});

describe("paso a QA de una HU", () => {
  it.each(["", "05. Diseño", "06. En Desarrollo", "09. Aprobada"])("pasa la etapa a 08 desde «%s»", (stage) => {
    const plan = planQaHandoff(workItem({ type: "User Story", stage }), { policy, storyAssignee: luis });
    expect(plan.changes).toMatchObject({ stage: "08. Pruebas en QA", assignee: "luis@test.co", state: "3. Entregado" });
  });

  it("no toca la etapa si ya está en 08", () => {
    const plan = planQaHandoff(workItem({ type: "User Story", stage: "08. Pruebas en QA" }), { policy });
    expect(plan.changes).not.toHaveProperty("stage");
  });
});
