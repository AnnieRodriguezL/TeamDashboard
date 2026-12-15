import { sprintName, type Sprint } from "../../core/domain/sprint";
import type { ProcessPolicy, WorkItemSummary } from "../../core/domain/work-item";
import type { SprintCatalog } from "../../core/ports/sprints";
import type { AzureClient } from "./azure-client";
import { iterations } from "./schemas";
import { toSummary } from "./work-item-mapper";
import { quote, type WorkItemQueries } from "./work-item-queries";

export class AzureSprints implements SprintCatalog {
  constructor(
    private readonly client: AzureClient,
    private readonly queries: WorkItemQueries,
    private readonly policy: ProcessPolicy,
  ) {}

  list(): Promise<Sprint[]> {
    return this.read();
  }

  async current(): Promise<Sprint | null> {
    const [sprint] = await this.read({ $timeframe: "current" });
    return sprint ?? null;
  }

  async findStory(sprintPath: string): Promise<WorkItemSummary | undefined> {
    const id = this.client.config.sprintStoryId ?? (await this.searchStory(sprintPath));
    if (!id) return undefined;
    const [raw] = await this.queries.read([id]);
    return raw && toSummary(raw, this.client.workItemUrl);
  }

  /** La HU se llama como el sprint. Primero en su iteración; si no, en cualquiera (a veces la crean en otra). */
  private async searchStory(sprintPath: string): Promise<number | undefined> {
    const conditions = [
      `[System.WorkItemType] = ${quote(this.policy.types.story)}`,
      `[System.Title] = ${quote(sprintName(sprintPath))}`,
      `[System.State] <> ${quote(this.policy.states.removed)}`,
    ];
    const [own] = await this.queries.search([...conditions, `[System.IterationPath] = ${quote(sprintPath)}`]);
    if (own) return own;
    const [other] = await this.queries.search(conditions);
    return other;
  }

  private async read(params?: Record<string, string>): Promise<Sprint[]> {
    const team = encodeURIComponent(this.client.config.team());
    const url = `${this.client.projectUrl}/${team}/_apis/work/teamsettings/iterations`;
    const { value } = await this.client.request({ url, params }, iterations);
    return value.map(({ name, path, attributes }) => ({
      name, path, startDate: attributes?.startDate ?? undefined, finishDate: attributes?.finishDate ?? undefined,
    }));
  }
}
