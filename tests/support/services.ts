import { DailyTasks } from "../../src/core/application/daily-tasks";
import { SprintResolver } from "../../src/core/application/sprint-resolver";
import { TaskRegistrar } from "../../src/core/application/task-registrar";
import type { Clock } from "../../src/core/ports/clock";
import type { FakeAzure } from "./fake-azure";
import { config, naming, policy, urlOf } from "./fixtures";

export const NOW = "2026-12-14T20:00:00.000Z";
const clock: Clock = { now: () => new Date(NOW) };

/** Servicios reales sobre Azure en memoria. */
export function servicesOn(azure: FakeAzure) {
  const { workweek, timeZone } = config;
  const sprintResolver = new SprintResolver(azure);
  const dailyTasks = new DailyTasks({
    reader: azure, writer: azure, finder: azure, sprints: azure, directory: azure,
    sprintResolver, urlOf, policy, workweek, timeZone, naming: () => naming,
  });
  const registrar = new TaskRegistrar({
    writer: azure, directory: azure, dailyTasks, clock, workweek, timeZone, finalState: policy.taskFinalState,
  });
  return { sprintResolver, dailyTasks, registrar };
}
