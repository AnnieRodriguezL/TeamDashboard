import { atTime, dateIn, workdayOf, type IsoDate, type Workweek } from "../domain/calendar-date";
import type { DailyEntry, DailyTaskRef } from "../domain/daily-task";
import { AppError, errorMessage } from "../domain/errors";
import { textToHtml } from "../domain/rich-text";
import type { Sprint } from "../domain/sprint";
import type { Clock } from "../ports/clock";
import type { TeamDirectory, WorkItemWriter } from "../ports/work-items";
import type { DailyTasks } from "./daily-tasks";

export type TaskRequest = { title: string; hours: number; description: string; date: IsoDate };

export type CreatedTask = {
  id: number;
  url: string;
  date: IsoDate;
  sprint: string;
  daily?: DailyTaskRef;
  /** La tarea quedó creada, pero no se pudo anotar en la tarea diaria. */
  dailyError?: string;
};

type Destination = {
  sprint: Sprint;
  parent: { id: number; areaPath: string };
  pullRequestArtifact?: string;
  /** Línea que se anota en la tarea diaria. */
  entryFor: (task: { id: number; url: string }) => DailyEntry;
};

type Deps = {
  writer: WorkItemWriter;
  directory: TeamDirectory;
  dailyTasks: DailyTasks;
  clock: Clock;
  workweek: Workweek;
  timeZone: string;
  finalState: string;
};

/** Pasos comunes de toda tarea nueva: crearla, cerrarla y anotarla en la tarea diaria. */
export class TaskRegistrar {
  constructor(private readonly deps: Deps) {}

  async register(request: TaskRequest, destination: Destination): Promise<CreatedTask> {
    const { writer, directory, finalState, dailyTasks } = this.deps;
    const { sprint, parent, pullRequestArtifact, entryFor } = destination;
    const task = await writer.createTask({
      title: request.title,
      description: textToHtml(request.description),
      hours: request.hours,
      iterationPath: sprint.path,
      areaPath: parent.areaPath,
      parentId: parent.id,
      assignee: (await directory.currentUser()).email,
      pullRequestArtifact,
      ...this.planningDates(request.date),
    });

    // El proceso de Azure no permite crear la tarea directamente cerrada.
    try {
      await writer.update(task.id, { state: finalState });
    } catch (error) {
      throw new AppError("external", `Tarea #${task.id} creada (${task.url}) pero no se pudo pasar a "${finalState}": ${errorMessage(error)}`);
    }

    const created: CreatedTask = { id: task.id, url: task.url, date: request.date, sprint: sprint.name };
    try {
      return { ...created, daily: await dailyTasks.append(request.date, sprint, entryFor(task)) };
    } catch (error) {
      return { ...created, dailyError: errorMessage(error) };
    }
  }

  /** Hoy: el momento actual. Otro día (registro atrasado): la jornada de ese día. */
  private planningDates(date: IsoDate): { start: string; end: string } {
    const { clock, workweek, timeZone } = this.deps;
    const now = clock.now();
    if (date === dateIn(now, timeZone)) return { start: now.toISOString(), end: now.toISOString() };
    const { start, end } = workdayOf(date, workweek);
    return { start: atTime(date, start, timeZone), end: atTime(date, end, timeZone) };
  }
}
