import type { DateRange } from "../domain/calendar-date";
import type { Person, WorkItem, WorkItemChanges, WorkItemSummary } from "../domain/work-item";

export interface WorkItemReader {
  get(id: number): Promise<WorkItem>;
  getSummaries(ids: readonly number[]): Promise<WorkItemSummary[]>;
  /** Work items recientes asignados al usuario, más los de la consulta guardada si está configurada. */
  listAssigned(types: readonly string[]): Promise<WorkItemSummary[]>;
}

export type TaskDraft = {
  title: string;
  /** HTML */
  description: string;
  iterationPath: string;
  areaPath: string;
  assignee: string;
  hours: number;
  start: string;
  end: string;
  parentId: number;
  pullRequestArtifact?: string;
};

export interface WorkItemWriter {
  createTask(draft: TaskDraft): Promise<{ id: number; url: string }>;
  /** Devuelve el work item tal como quedó guardado. */
  update(id: number, changes: WorkItemChanges): Promise<WorkItem>;
}

/** Búsquedas de tareas propias por título, creadas dentro de un rango de fechas. */
export interface TaskFinder {
  findByTitle(title: string, created: DateRange): Promise<number | undefined>;
  findByTitleText(text: string, created: DateRange): Promise<WorkItemSummary[]>;
}

export interface TeamDirectory {
  /** Quien usa la app. */
  currentUser(): Promise<Person>;
  listMembers(): Promise<Person[]>;
}
