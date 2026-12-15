import { errorMessage } from "../domain/errors";
import { planQaHandoff, remainingDevTags } from "../domain/qa-handoff";
import { hasChanges, type Person, type ProcessPolicy } from "../domain/work-item";
import type { WorkItemReader, WorkItemWriter } from "../ports/work-items";

export type HandoffResult = { id: number; changes: string[]; warnings: string[]; error?: string };

/** Pasa a QA los bugs o HUs notificados, uno por uno: un error no frena a los demás. */
export class HandoffToQa {
  constructor(
    private readonly reader: WorkItemReader,
    private readonly writer: WorkItemWriter,
    private readonly policy: ProcessPolicy,
  ) {}

  async execute(ids: readonly number[], storyAssignee?: Person): Promise<HandoffResult[]> {
    const results: HandoffResult[] = [];
    for (const id of ids) {
      try {
        results.push(await this.handoff(id, storyAssignee));
      } catch (error) {
        results.push({ id, changes: [], warnings: [], error: errorMessage(error) });
      }
    }
    return results;
  }

  private async handoff(id: number, storyAssignee?: Person): Promise<HandoffResult> {
    const plan = planQaHandoff(await this.reader.get(id), { policy: this.policy, storyAssignee });
    if (!hasChanges(plan.changes)) return { id, changes: plan.messages, warnings: plan.warnings };

    const updated = await this.writer.update(id, plan.changes);
    const leftover = await this.ensureTags(id, updated.tags, plan.changes.tags);
    const warnings = leftover.length
      ? [...plan.warnings, `Azure no quitó las etiquetas ${leftover.join(", ")}: quítalas a mano`]
      : plan.warnings;
    return { id, changes: plan.messages, warnings };
  }

  /** Azure a veces conserva etiquetas que debían quitarse: se reintenta una vez. Devuelve las que persisten. */
  private async ensureTags(id: number, current: string[], expected?: string[]): Promise<string[]> {
    if (!expected || !remainingDevTags(current, this.policy).length) return [];
    const retried = await this.writer.update(id, { tags: expected });
    return remainingDevTags(retried.tags, this.policy);
  }
}
