import { atTime, halfYearAround, workdayOf, type IsoDate, type Workweek } from "../domain/calendar-date";
import {
  appendEntry, dailyTitle, dailyTitleEnding, groupsDay, initialDescription, readDailyReport,
  type DailyEntry, type DailyReport, type DailyTaskNaming, type DailyTaskRef,
} from "../domain/daily-task";
import { AppError } from "../domain/errors";
import { textToLinkedHtml } from "../domain/rich-text";
import { sprintName, type Sprint } from "../domain/sprint";
import { sameLabel } from "../domain/text";
import { hasChanges, type ProcessPolicy, type WorkItem, type WorkItemChanges, type WorkItemSummary, type WorkItemUrl } from "../domain/work-item";
import type { SprintCatalog } from "../ports/sprints";
import type { TaskFinder, TeamDirectory, WorkItemReader, WorkItemWriter } from "../ports/work-items";
import type { SprintResolver } from "./sprint-resolver";

export type DailyTasksDeps = {
  reader: WorkItemReader;
  writer: WorkItemWriter;
  finder: TaskFinder;
  sprints: SprintCatalog;
  sprintResolver: SprintResolver;
  directory: TeamDirectory;
  urlOf: WorkItemUrl;
  policy: ProcessPolicy;
  naming: () => DailyTaskNaming;
  workweek: Workweek;
  timeZone: string;
};

/** Qué pasó con la tarea diaria al registrar las horas. */
export type DailyTaskOutcome =
  | { kind: "published"; id: number; url: string; state: string; created: boolean; closed: boolean }
  /** El día está en una tarea agrupada hecha a mano: no se toca. */
  | { kind: "grouped"; id: number };

/** Ciclo de vida de la tarea diaria: buscarla, crearla, anotar en ella y cerrarla. */
export class DailyTasks {
  constructor(private readonly deps: DailyTasksDeps) {}

  async getReport(date: IsoDate): Promise<DailyReport | null> {
    const task = await this.find(date);
    return task ? readDailyReport(task, this.deps.urlOf) : null;
  }

  /** Anota algo en la tarea del día, creándola si no existe. */
  async append(date: IsoDate, sprint: Sprint, entry: DailyEntry): Promise<DailyTaskRef> {
    const existing = await this.find(date);
    const task = existing ?? (await this.create(date, sprint));
    const changes: WorkItemChanges = {};

    const description = appendEntry(task.description, entry);
    if (description !== task.description) changes.description = description;
    // Las horas son siempre las de la jornada: nunca se suman las de los bugs.
    const { hours } = workdayOf(date, this.deps.workweek);
    if (task.originalEstimate !== hours) changes.originalEstimate = hours;
    if (task.completedWork !== hours) changes.completedWork = hours;

    if (hasChanges(changes)) await this.deps.writer.update(task.id, changes);
    return { id: task.id, url: task.url, created: !existing };
  }

  /** Enlace a la tarea que incluye el día o, si aún no existe, a la HU donde se creará. No modifica nada. */
  async linkFor(date: IsoDate): Promise<string> {
    const task = (await this.find(date)) ?? (await this.findGrouped(date));
    return (task ?? (await this.requireSprintStory(await this.deps.sprintResolver.require(date)))).url;
  }

  /** Tarea que incluye el día, creándola si no existe. `created` trae la recién creada. */
  async ensure(date: IsoDate): Promise<{ url: string; created?: WorkItem }> {
    const task = (await this.find(date)) ?? (await this.findGrouped(date));
    if (task) return { url: task.url };
    const created = await this.create(date, await this.deps.sprintResolver.require(date));
    return { url: created.url, created };
  }

  /**
   * Deja en la tarea del día exactamente lo reportado y la cierra. Si no existe, la crea.
   * `justCreated`: la que devolvió `ensure`, para no volver a buscarla.
   */
  async publish(date: IsoDate, reportText: string, justCreated?: WorkItem): Promise<DailyTaskOutcome> {
    const existing = justCreated ?? (await this.find(date));
    if (!existing) {
      const grouped = await this.findGrouped(date);
      if (grouped) return { kind: "grouped", id: grouped.id };
    }
    const task = existing ?? (await this.create(date, await this.deps.sprintResolver.require(date)));

    const { taskFinalState } = this.deps.policy;
    const closed = !sameLabel(task.state, taskFinalState);
    await this.deps.writer.update(task.id, {
      description: textToLinkedHtml(reportText, task.description, this.deps.urlOf),
      ...(closed && { state: taskFinalState }),
    });
    return {
      kind: "published", id: task.id, url: task.url, created: !existing || !!justCreated, closed,
      state: closed ? taskFinalState : task.state,
    };
  }

  /** HU del sprint, de la que cuelgan la tarea diaria y las tareas sin bug. */
  async requireSprintStory(sprint: Sprint): Promise<WorkItemSummary> {
    const story = await this.deps.sprints.findStory(sprint.path);
    if (story) return story;
    throw new AppError(
      "not-found",
      `No existe todavía la HU "${sprintName(sprint.path)}" en Azure (la tarea diaria cuelga de ella). ` +
        `Cuando la creen, vuelve a intentarlo, o fíjala con AZDO_SPRINT_STORY_ID en .env.`,
    );
  }

  private async find(date: IsoDate): Promise<WorkItem | null> {
    const id = await this.deps.finder.findByTitle(dailyTitle(date, this.deps.naming()), halfYearAround(date));
    return id ? this.deps.reader.get(id) : null;
  }

  private async findGrouped(date: IsoDate): Promise<WorkItemSummary | undefined> {
    const naming = this.deps.naming();
    const candidates = await this.deps.finder.findByTitleText(dailyTitleEnding(date, naming), halfYearAround(date));
    return candidates.find((task) => groupsDay(task.title, date, naming));
  }

  private async create(date: IsoDate, sprint: Sprint): Promise<WorkItem> {
    const { writer, directory, workweek, timeZone, policy } = this.deps;
    const story = await this.requireSprintStory(sprint);
    const workday = workdayOf(date, workweek);
    const { id } = await writer.createTask({
      title: dailyTitle(date, this.deps.naming()),
      description: initialDescription(date),
      iterationPath: sprint.path,
      areaPath: story.areaPath,
      assignee: (await directory.currentUser()).email,
      hours: workday.hours,
      start: atTime(date, workday.start, timeZone),
      end: atTime(date, workday.end, timeZone),
      parentId: story.id,
    });
    return writer.update(id, { state: policy.states.inProgress });
  }
}
