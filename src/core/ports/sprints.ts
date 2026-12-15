import type { Sprint } from "../domain/sprint";
import type { WorkItemSummary } from "../domain/work-item";

export interface SprintCatalog {
  list(): Promise<Sprint[]>;
  current(): Promise<Sprint | null>;
  /** HU que agrupa el trabajo del sprint: padre de la tarea diaria. */
  findStory(sprintPath: string): Promise<WorkItemSummary | undefined>;
}
