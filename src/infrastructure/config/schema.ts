import { z } from "zod";

/** Forma de config/app.config.json: valores del proceso y de los servicios. Sin secretos. */
const text = z.string().min(1);
const texts = z.array(text).min(1);
const positive = z.number().positive();
const workday = z.object({ hours: z.number().min(0), start: text, end: text });

export const fileConfigSchema = z.object({
  locale: text,
  timezone: text,
  workweek: z.object({
    monday: workday, tuesday: workday, wednesday: workday, thursday: workday,
    friday: workday, saturday: workday, sunday: workday,
  }),
  process: z.object({
    types: z.object({ bug: text, story: text, task: text }),
    states: z.object({ planning: text, inProgress: text, delivered: text, closed: text, removed: text }),
    activityTypes: texts,
    activityStates: texts,
    taskFinalState: text,
    taskActivity: text,
    taskSubActivity: text,
    devTags: texts,
    qaTag: text,
    qaStage: text,
    dailyTaskPrefix: text,
  }),
  pullRequestTemplate: z.object({ changes: text, tests: text }),
  azure: z.object({
    baseUrl: z.url(),
    apiVersion: text,
    commentsApiVersion: text,
    activityWindowDays: positive,
    batchSize: positive,
    teamPageSize: positive,
    customFields: z.object({ stage: text, qaAssignee: text, subActivity: text, deliveredDate: text }),
  }),
  google: z.object({
    authorizeUrl: z.url(),
    tokenUrl: z.url(),
    calendarApiUrl: z.url(),
    calendarScope: z.url(),
    calendarId: text,
    ignoredEventTypes: z.array(text),
  }),
  ripor: z.object({
    connectorFile: text,
    timeoutMs: positive,
    taskId: positive,
    taskName: text,
    minHours: positive,
    minDescriptionLength: positive,
    defaultTransport: text,
    favoriteTransports: z.array(text),
  }),
  evidence: z.object({ maxFileMb: positive }),
  ui: z.object({ defaultTaskTitle: text, notifyActions: texts }),
  http: z.object({ timeoutMs: positive }),
  storage: z.object({ dataDir: text, docsDir: text }),
  docs: z.array(z.object({ id: text, file: text, label: text })).min(1),
});
