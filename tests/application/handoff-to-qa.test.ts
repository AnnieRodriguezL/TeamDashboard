import { expect, it } from "vitest";
import { HandoffToQa } from "../../src/core/application/handoff-to-qa";
import type { WorkItemChanges } from "../../src/core/domain/work-item";
import { FakeAzure } from "../support/fake-azure";
import { policy, workItem } from "../support/fixtures";

/** Azure que conserva las etiquetas viejas las primeras veces. */
class StubbornAzure extends FakeAzure {
  constructor(private stubbornTimes: number) {
    super(workItem({ tags: ["En Dev"] }));
  }
  override async update(id: number, changes: WorkItemChanges) {
    const updated = await super.update(id, changes);
    return this.stubbornTimes-- > 0 ? { ...updated, tags: ["En Dev", ...updated.tags] } : updated;
  }
}

it("reintenta si Azure conserva las etiquetas de desarrollo", async () => {
  const azure = new StubbornAzure(1);
  const [result] = await new HandoffToQa(azure, azure, policy).execute([10]);
  expect(azure.updates).toHaveLength(2);
  expect(result.warnings.join()).not.toContain("En Dev");
});

it("avisa si las etiquetas persisten", async () => {
  const azure = new StubbornAzure(2);
  const [result] = await new HandoffToQa(azure, azure, policy).execute([10]);
  expect(result.warnings.join()).toContain("En Dev");
});

it("un error en un item no frena a los demás", async () => {
  const azure = new FakeAzure(workItem());
  const results = await new HandoffToQa(azure, azure, policy).execute([999, 10]);
  expect(results.map((result) => !!result.error)).toEqual([true, false]);
});
