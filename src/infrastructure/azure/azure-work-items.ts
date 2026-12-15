import type { DateRange } from "../../core/domain/calendar-date";
import type { ProcessPolicy, WorkItem, WorkItemChanges, WorkItemSummary } from "../../core/domain/work-item";
import type { TaskDraft, TaskFinder, WorkItemReader, WorkItemWriter } from "../../core/ports/work-items";
import type { AzureClient } from "./azure-client";
import { rawWorkItem } from "./schemas";
import { toCreationPatch, toPatch, toSummary, toWorkItem } from "./work-item-mapper";
import { quote, type WorkItemQueries } from "./work-item-queries";

const JSON_PATCH = { "Content-Type": "application/json-patch+json" };

export class AzureWorkItems implements WorkItemReader, WorkItemWriter, TaskFinder {
  constructor(
    private readonly client: AzureClient,
    private readonly queries: WorkItemQueries,
    private readonly policy: ProcessPolicy,
  ) {}

  async get(id: number): Promise<WorkItem> {
    const raw = await this.client.request({ url: this.itemUrl(id) }, rawWorkItem);
    return toWorkItem(raw, this.client.workItemUrl, this.client.config.customFields);
  }

  async getSummaries(ids: readonly number[]): Promise<WorkItemSummary[]> {
    return (await this.queries.read(ids)).map((raw) => toSummary(raw, this.client.workItemUrl));
  }

  async listAssigned(types: readonly string[]): Promise<WorkItemSummary[]> {
    const { savedQueryId, activityWindowDays } = this.client.config;
    // La consulta guardada puede traer solo bugs: por eso también se buscan los tipos directamente.
    const [saved, assigned] = await Promise.all([
      savedQueryId ? this.queries.runSaved(savedQueryId) : [],
      this.queries.search([
        `[System.WorkItemType] IN (${types.map(quote).join(", ")})`,
        "[System.AssignedTo] = @me",
        `[System.ChangedDate] > @today - ${activityWindowDays}`,
      ]),
    ]);
    return this.getSummaries([...new Set([...saved, ...assigned])]);
  }

  async findByTitle(title: string, created: DateRange): Promise<number | undefined> {
    const [id] = await this.queries.search([`[System.Title] = ${quote(title)}`, ...this.ownTasks(created)]);
    return id;
  }

  async findByTitleText(text: string, created: DateRange): Promise<WorkItemSummary[]> {
    return this.getSummaries(await this.queries.search([`[System.Title] CONTAINS ${quote(text)}`, ...this.ownTasks(created)]));
  }

  async createTask(draft: TaskDraft): Promise<{ id: number; url: string }> {
    const { organizationUrl, projectUrl, workItemUrl, config } = this.client;
    const { id } = await this.client.request({
      method: "POST",
      url: `${projectUrl}/_apis/wit/workitems/$${encodeURIComponent(this.policy.types.task)}`,
      headers: JSON_PATCH,
      data: toCreationPatch(draft, this.policy, config.customFields, (parent) => `${organizationUrl}/_apis/wit/workItems/${parent}`),
    }, rawWorkItem);
    return { id, url: workItemUrl(id) };
  }

  async update(id: number, changes: WorkItemChanges): Promise<WorkItem> {
    const { customFields } = this.client.config;
    const raw = await this.client.request({
      method: "PATCH", url: this.itemUrl(id), headers: JSON_PATCH, data: toPatch(changes, customFields),
    }, rawWorkItem);
    return toWorkItem(raw, this.client.workItemUrl, customFields);
  }

  private itemUrl(id: number): string {
    return `${this.client.projectUrl}/_apis/wit/workitems/${id}`;
  }

  private ownTasks({ from, to }: DateRange): string[] {
    return [
      `[System.WorkItemType] = ${quote(this.policy.types.task)}`,
      `[System.State] <> ${quote(this.policy.states.removed)}`,
      "[System.AssignedTo] = @me",
      `[System.CreatedDate] >= ${quote(from)}`,
      `[System.CreatedDate] < ${quote(to)}`,
    ];
  }
}
