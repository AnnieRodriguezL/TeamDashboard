import { describePullRequest, readSection, type LinkedItem, type PullRequestTemplate } from "../domain/pull-request";
import { sameLabel } from "../domain/text";
import type { PullRequestReader } from "../ports/pull-requests";
import type { WorkItemReader } from "../ports/work-items";

export type PullRequestDetails = {
  id: number;
  title: string;
  url: string;
  /** Los bugs van primero: son el padre natural de la tarea. */
  workItems: LinkedItem[];
  /** false = el PR no tiene ninguna de las secciones de la plantilla. */
  followsTemplate: boolean;
  suggestedDescription: string;
};

export class GetPullRequest {
  constructor(
    private readonly pullRequests: PullRequestReader,
    private readonly reader: WorkItemReader,
    private readonly template: PullRequestTemplate,
    private readonly bugType: string,
  ) {}

  async execute(id: number): Promise<PullRequestDetails> {
    const pullRequest = await this.pullRequests.get(id);
    const items = await this.reader.getSummaries(pullRequest.workItemIds);
    const isBug = (item: { type: string }) => Number(sameLabel(item.type, this.bugType));
    const sections = {
      changes: readSection(pullRequest.description, this.template.changes, this.template),
      tests: readSection(pullRequest.description, this.template.tests, this.template),
    };
    return {
      id: pullRequest.id,
      title: pullRequest.title,
      url: pullRequest.url,
      workItems: items
        .map(({ id: itemId, title, type, state }) => ({ id: itemId, title, type, state }))
        .sort((a, b) => isBug(b) - isBug(a)),
      followsTemplate: !!(sections.changes || sections.tests),
      suggestedDescription: describePullRequest(pullRequest, sections, this.template),
    };
  }
}
