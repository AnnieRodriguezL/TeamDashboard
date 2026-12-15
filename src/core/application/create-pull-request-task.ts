import { pullRequestEntry } from "../domain/daily-task";
import { validationError } from "../domain/errors";
import type { PullRequestReader } from "../ports/pull-requests";
import type { DailyTasks } from "./daily-tasks";
import type { SprintResolver } from "./sprint-resolver";
import type { CreatedTask, TaskRegistrar, TaskRequest } from "./task-registrar";

/** Crea la tarea de un PR sin work items: cuelga de la HU del sprint y queda enlazada al PR. */
export class CreatePullRequestTask {
  constructor(
    private readonly pullRequests: PullRequestReader,
    private readonly sprints: SprintResolver,
    private readonly dailyTasks: DailyTasks,
    private readonly registrar: TaskRegistrar,
  ) {}

  async execute({ pullRequestId, ...request }: TaskRequest & { pullRequestId: number }): Promise<CreatedTask & { prUrl: string }> {
    const pullRequest = await this.pullRequests.get(pullRequestId);
    if (pullRequest.workItemIds.length) {
      const linked = pullRequest.workItemIds.map((id) => `#${id}`).join(", ");
      throw validationError(`El PR #${pullRequest.id} ya tiene work items asociados (${linked}). Usa la pestaña de tarea de bug.`);
    }
    const sprint = await this.sprints.require(request.date);
    const task = await this.registrar.register(request, {
      sprint,
      parent: await this.dailyTasks.requireSprintStory(sprint),
      pullRequestArtifact: pullRequest.artifactUrl,
      entryFor: (created) => pullRequestEntry(pullRequest, created),
    });
    return { ...task, prUrl: pullRequest.url };
  }
}
