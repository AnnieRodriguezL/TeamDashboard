import os from "node:os";
import path from "node:path";
import fileConfigJson from "../../../config/app.config.json";
import { AppError } from "../../core/domain/errors";
import { fileConfigSchema } from "./schema";

export type Env = Readonly<Record<string, string | undefined>>;

/** Valor de una variable de entorno; vacía cuenta como ausente. */
const optional = (env: Env, name: string): string | undefined => env[name]?.trim() || undefined;

function required(env: Env, name: string): string {
  const value = optional(env, name);
  if (!value) throw new AppError("config", `Falta la variable de entorno ${name} (ver .env.example)`);
  return value;
}

const list = (env: Env, name: string): string[] | undefined =>
  optional(env, name)?.split(",").map((item) => item.trim()).filter(Boolean);

function positiveNumber(env: Env, name: string): number | undefined {
  const value = optional(env, name);
  if (value === undefined) return undefined;
  const number = Number(value);
  if (!(number > 0)) throw new AppError("config", `${name} debe ser un número mayor que 0`);
  return number;
}

/**
 * Configuración de la app: los valores de config/app.config.json y, encima, los de .env.
 * Los datos personales obligatorios se leen al usarlos (funciones), para que la falta de uno
 * solo afecte a lo que lo necesita.
 */
export function loadConfig(env: Env, file: unknown = fileConfigJson) {
  const config = fileConfigSchema.parse(file);
  const { process: workflow, azure, google, ripor, locale } = config;

  return {
    locale,
    timeZone: optional(env, "TIMEZONE") ?? config.timezone,
    workweek: config.workweek,
    policy: {
      ...workflow,
      states: { ...workflow.states, delivered: optional(env, "AZDO_DELIVERED_STATE") ?? workflow.states.delivered },
      activityTypes: list(env, "AZDO_ACTIVITY_TYPES") ?? workflow.activityTypes,
      activityStates: list(env, "AZDO_BUG_STATES") ?? workflow.activityStates,
      taskFinalState: optional(env, "AZDO_TASK_FINAL_STATE") ?? workflow.taskFinalState,
    },
    dailyTaskNaming: () => ({ prefix: workflow.dailyTaskPrefix, suffix: required(env, "AZDO_DAILY_SUFFIX"), locale }),
    pullRequestTemplate: config.pullRequestTemplate,
    azure: {
      ...azure,
      savedQueryId: optional(env, "AZDO_BUGS_QUERY_ID"),
      sprintStoryId: positiveNumber(env, "AZDO_SPRINT_STORY_ID"),
      account: () => ({
        organization: required(env, "AZDO_ORG"),
        project: required(env, "AZDO_PROJECT"),
        token: required(env, "AZDO_PAT"),
      }),
      team: () => required(env, "AZDO_TEAM"),
    },
    google: {
      ...google,
      calendarId: optional(env, "GOOGLE_CALENDAR_ID") ?? google.calendarId,
      script: {
        url: optional(env, "GOOGLE_CALENDAR_SCRIPT_URL"),
        token: optional(env, "GOOGLE_CALENDAR_SCRIPT_TOKEN") ?? "",
      },
      oauthEnabled: !!optional(env, "GOOGLE_CLIENT_ID"),
      oauthClient: () => ({
        id: required(env, "GOOGLE_CLIENT_ID"),
        secret: required(env, "GOOGLE_CLIENT_SECRET"),
        redirectUri: required(env, "GOOGLE_REDIRECT_URI"),
      }),
      chatWebhookUrl: () => required(env, "GOOGLE_CHAT_WEBHOOK_URL"),
    },
    ripor: {
      ...ripor,
      connectorPath: optional(env, "RIPOR_MCP_PATH") ?? path.join(os.homedir(), ripor.connectorFile),
      taskId: positiveNumber(env, "RIPOR_TASK_ID") ?? ripor.taskId,
    },
    evidence: config.evidence,
    ui: config.ui,
    http: config.http,
    storage: {
      dataDir: path.join(process.cwd(), config.storage.dataDir),
      docsDir: path.join(process.cwd(), config.storage.docsDir),
    },
    docs: config.docs,
  };
}

export type AppConfig = ReturnType<typeof loadConfig>;
