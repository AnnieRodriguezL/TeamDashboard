import type { DateRange } from "../../src/core/domain/calendar-date";
import type { ImageFile } from "../../src/core/domain/evidence";
import type { Sprint } from "../../src/core/domain/sprint";
import type { WorkItem, WorkItemChanges } from "../../src/core/domain/work-item";
import type { Discussions } from "../../src/core/ports/discussions";
import type { SprintCatalog } from "../../src/core/ports/sprints";
import type { TaskDraft, TaskFinder, TeamDirectory, WorkItemReader, WorkItemWriter } from "../../src/core/ports/work-items";
import { urlOf, workItem } from "./fixtures";

const SPRINT: Sprint = { name: "Sprint 53", path: "Proyecto\\Sprint 53", startDate: "2026-11-24T00:00:00Z", finishDate: "2026-12-15T00:00:00Z" };
export const STORY_ID = 1;

/** Azure DevOps en memoria: implementa los mismos puertos que el adaptador real. */
export class FakeAzure implements WorkItemReader, WorkItemWriter, TaskFinder, SprintCatalog, TeamDirectory, Discussions {
  readonly items = new Map<number, WorkItem>([[STORY_ID, workItem({ id: STORY_ID, type: "User Story", title: "Sprint 53" })]]);
  readonly drafts: TaskDraft[] = [];
  readonly updates: { id: number; changes: WorkItemChanges }[] = [];
  readonly comments: { id: number; html: string }[] = [];
  failComments = false;
  private nextId = 100;

  constructor(...items: WorkItem[]) {
    items.forEach((item) => this.items.set(item.id, item));
  }

  async get(id: number) {
    const item = this.items.get(id);
    if (!item) throw new Error(`No existe ${id}`);
    return item;
  }
  async getSummaries(ids: readonly number[]) {
    return ids.flatMap((id) => this.items.get(id) ?? []);
  }
  async listAssigned() {
    return [...this.items.values()];
  }
  async createTask(draft: TaskDraft) {
    const id = this.nextId++;
    this.drafts.push(draft);
    this.items.set(id, workItem({
      id, url: urlOf(id), type: "Task", title: draft.title, description: draft.description, state: "1. En Planeacion",
      originalEstimate: draft.hours, completedWork: draft.hours,
    }));
    return { id, url: urlOf(id) };
  }
  async update(id: number, { assignee, ...changes }: WorkItemChanges) {
    this.updates.push({ id, changes: { ...changes, ...(assignee && { assignee }) } });
    const updated = { ...(await this.get(id)), ...changes, ...(assignee && { assignedTo: { name: assignee, email: assignee } }) };
    this.items.set(id, updated);
    return updated;
  }
  async findByTitle(title: string, _created: DateRange) {
    return [...this.items.values()].find((item) => item.title === title)?.id;
  }
  async findByTitleText(text: string, _created: DateRange) {
    return [...this.items.values()].filter((item) => item.title.includes(text));
  }
  async list() {
    return [SPRINT];
  }
  async current() {
    return SPRINT;
  }
  async findStory() {
    return this.items.get(STORY_ID);
  }
  async currentUser() {
    return { name: "Ana Diaz", email: "ana@test.co" };
  }
  async listMembers() {
    return [];
  }
  async upload({ name }: ImageFile) {
    return { name, url: `https://azure.test/adjuntos/${name}` };
  }
  async comment(id: number, html: string) {
    if (this.failComments) throw new Error("sin permiso");
    this.comments.push({ id, html });
  }
}
