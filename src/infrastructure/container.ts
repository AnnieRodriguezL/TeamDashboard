import { AssignWorkItem } from "../core/application/assign-work-item";
import { ChangeState } from "../core/application/change-state";
import { CreateBugTask } from "../core/application/create-bug-task";
import { CreatePullRequestTask } from "../core/application/create-pull-request-task";
import { DailyTasks } from "../core/application/daily-tasks";
import { DayEvidence } from "../core/application/day-evidence";
import { GetDay } from "../core/application/get-day";
import { GetDocument } from "../core/application/get-document";
import { GetTeam } from "../core/application/get-team";
import { GetPullRequest } from "../core/application/get-pull-request";
import { GetReportDay } from "../core/application/get-report-day";
import { HandoffToQa } from "../core/application/handoff-to-qa";
import { PublishEvidence } from "../core/application/publish-evidence";
import { RegisterDay } from "../core/application/register-day";
import { SendNotification } from "../core/application/send-notification";
import { SprintResolver } from "../core/application/sprint-resolver";
import { TaskRegistrar } from "../core/application/task-registrar";
import type { CalendarAuthorization } from "../core/ports/calendar";
import type { Clock } from "../core/ports/clock";
import type { TeamDirectory } from "../core/ports/work-items";
import { AzureClient } from "./azure/azure-client";
import { AzureDirectory } from "./azure/azure-directory";
import { AzureDiscussions } from "./azure/azure-discussions";
import { AzurePullRequests } from "./azure/azure-pull-requests";
import { AzureSprints } from "./azure/azure-sprints";
import { AzureWorkItems } from "./azure/azure-work-items";
import { WorkItemQueries } from "./azure/work-item-queries";
import { loadConfig, type AppConfig } from "./config/config";
import { GoogleAuthorization } from "./google/google-authorization";
import { GoogleCalendar } from "./google/google-calendar";
import { GoogleChat } from "./google/google-chat";
import { createHttpClient } from "./http/external-service";
import { RiporTimeReporting } from "./ripor/ripor-time-reporting";
import { FileDocumentLibrary } from "./storage/file-document-library";
import { FileEvidenceStore } from "./storage/file-evidence-store";

/** Raíz de composición: el único lugar que decide qué adaptador usa cada puerto. */
export function createContainer(config: AppConfig) {
  const { policy, workweek, timeZone } = config;
  const clock: Clock = { now: () => new Date() };
  const http = createHttpClient(config.http.timeoutMs);

  // Adaptadores
  const azure = new AzureClient(http, config.azure);
  const queries = new WorkItemQueries(azure);
  const workItems = new AzureWorkItems(azure, queries, policy);
  const sprints = new AzureSprints(azure, queries, policy);
  const pullRequests = new AzurePullRequests(azure);
  const azureDirectory = new AzureDirectory(azure, config.locale);
  const googleAuthorization = new GoogleAuthorization(http, config.google, config.storage.dataDir, clock);
  const calendar = new GoogleCalendar(http, config.google, googleAuthorization, timeZone);
  const timeReporting = new RiporTimeReporting(config.ripor);
  const evidenceStore = new FileEvidenceStore(config.storage.dataDir, clock);

  // Servicios compartidos por los casos de uso
  const directory: TeamDirectory = azureDirectory;
  const calendarAuthorization: CalendarAuthorization = googleAuthorization;
  const sprintResolver = new SprintResolver(sprints);
  const dailyTasks = new DailyTasks({
    reader: workItems, writer: workItems, finder: workItems,
    sprints, sprintResolver, directory, policy, workweek, timeZone,
    urlOf: azure.workItemUrl,
    naming: config.dailyTaskNaming,
  });
  const registrar = new TaskRegistrar({
    writer: workItems, directory, dailyTasks, clock, workweek, timeZone, finalState: policy.taskFinalState,
  });
  const publishEvidence = new PublishEvidence(new AzureDiscussions(azure), azure.workItemUrl, config.evidence.maxFileMb);

  return {
    config,
    clock,
    getTeam: new GetTeam(directory),
    calendarAuthorization,
    publishEvidence,
    getDay: new GetDay(workItems, sprintResolver, calendar, clock, policy, timeZone),
    changeState: new ChangeState(workItems, policy.states),
    assignWorkItem: new AssignWorkItem(workItems),
    handoffToQa: new HandoffToQa(workItems, workItems, policy),
    sendNotification: new SendNotification(new GoogleChat(http, config.google)),
    getPullRequest: new GetPullRequest(pullRequests, workItems, config.pullRequestTemplate, policy.types.bug),
    createBugTask: new CreateBugTask(workItems, sprintResolver, registrar),
    createPullRequestTask: new CreatePullRequestTask(pullRequests, sprintResolver, dailyTasks, registrar),
    dayEvidence: new DayEvidence(evidenceStore, config.evidence.maxFileMb),
    getReportDay: new GetReportDay(dailyTasks, timeReporting, clock, workweek, timeZone),
    registerDay: new RegisterDay(timeReporting, dailyTasks, evidenceStore, publishEvidence, config.ripor),
    getDocument: new GetDocument(new FileDocumentLibrary(config.storage.docsDir, config.docs)),
  };
}

export type Container = ReturnType<typeof createContainer>;

let instance: Container | undefined;

/** Contenedor de la app, creado en el primer uso. */
export const getContainer = (): Container => (instance ??= createContainer(loadConfig(process.env)));
