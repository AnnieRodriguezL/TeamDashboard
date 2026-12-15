import { bugEntry } from "../domain/daily-task";
import { AppError } from "../domain/errors";
import type { WorkItemReader } from "../ports/work-items";
import type { SprintResolver } from "./sprint-resolver";
import type { CreatedTask, TaskRegistrar, TaskRequest } from "./task-registrar";

/** Crea la tarea que documenta la solución de un bug, como hija suya. */
export class CreateBugTask {
  constructor(
    private readonly reader: WorkItemReader,
    private readonly sprints: SprintResolver,
    private readonly registrar: TaskRegistrar,
  ) {}

  async execute({ parentId, ...request }: TaskRequest & { parentId: number }): Promise<CreatedTask> {
    const [bug] = await this.reader.getSummaries([parentId]);
    if (!bug) throw new AppError("not-found", `No existe el work item ${parentId}`);
    return this.registrar.register(request, {
      sprint: await this.sprints.require(request.date),
      parent: bug,
      entryFor: (task) => bugEntry(bug, task),
    });
  }
}
