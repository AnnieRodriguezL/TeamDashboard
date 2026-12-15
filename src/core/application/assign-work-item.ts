import type { WorkItemWriter } from "../ports/work-items";

export class AssignWorkItem {
  constructor(private readonly writer: WorkItemWriter) {}

  async execute(id: number, account: string): Promise<{ id: number; assignedTo: string }> {
    const { assignedTo } = await this.writer.update(id, { assignee: account });
    return { id, assignedTo: assignedTo?.name || account };
  }
}
