import { validationError } from "../domain/errors";
import { sameLabel } from "../domain/text";
import { selectableStates, type ProcessStates } from "../domain/work-item";
import type { WorkItemWriter } from "../ports/work-items";

export class ChangeState {
  constructor(private readonly writer: WorkItemWriter, private readonly states: ProcessStates) {}

  async execute(id: number, state: string): Promise<{ id: number; state: string }> {
    const target = selectableStates(this.states).find((candidate) => sameLabel(candidate, state));
    if (!target) throw validationError(`Estado no permitido: "${state}"`);
    const updated = await this.writer.update(id, { state: target });
    return { id, state: updated.state };
  }
}
