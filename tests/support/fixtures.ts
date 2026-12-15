import type { ProcessPolicy, WorkItem } from "../../src/core/domain/work-item";
import type { TimeReport } from "../../src/core/domain/time-report";
import { loadConfig } from "../../src/infrastructure/config/config";

export const config = loadConfig({ AZDO_DAILY_SUFFIX: "Ana_Diaz" });
export const policy: ProcessPolicy = config.policy;
export const naming = config.dailyTaskNaming();
export const urlOf = (id: number) => `https://azure.test/_workitems/edit/${id}`;

export const workItem = (overrides: Partial<WorkItem> = {}): WorkItem => ({
  id: 10, url: urlOf(10), type: "Bug", title: "Falla al guardar", state: "2. En Curso", changedDate: "2026-12-14T15:00:00Z",
  areaPath: "Proyecto", assignedTo: { name: "Ana", email: "ana@test.co" }, completedWork: null,
  description: "", tags: [], stage: "", qaAssignee: null, originalEstimate: null, ...overrides,
});

export const timeReport = (overrides: Partial<TimeReport> = {}): TimeReport => ({
  date: "2026-12-14", projectId: 1, taskId: 2, hours: 8.5, evidenceUrl: "https://azure.test/1",
  description: "14/12/2026\n\nReuniones:\n- 09:30 – 10:00 Daily técnico de frontend\n- Bug 34 - Falla", ...overrides,
});
