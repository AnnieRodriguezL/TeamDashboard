import { z } from "zod";
import type { IsoDate } from "../../core/domain/calendar-date";
import type { ReportReceipt, ReportValidation, ReportingDay, TimeReport } from "../../core/domain/time-report";
import type { TimeReporting } from "../../core/ports/time-reporting";
import type { AppConfig } from "../config/config";
import { McpSession } from "./mcp-session";

/** Herramientas del conector oficial. Aplica las mismas reglas que la web de RIPOR. */
const TOOL = {
  day: "estado_de_fecha",
  assignments: "mis_asignaciones",
  validate: "preparar_reporte",
  register: "registrar_reporte",
} as const;

const problem = z.union([
  z.string(),
  z.looseObject({ mensaje: z.string().optional() }).transform((item) => item.mensaje ?? JSON.stringify(item)),
]);
const problems = z.array(problem).nullish().transform((items) => items ?? []);

const dayStatus = z.object({
  puede_reportar: z.boolean(),
  motivos: problems,
  horas: z.object({ limite_del_dia: z.number(), ya_reportadas: z.number(), disponibles: z.number() }),
  actividades_del_dia: z.array(z.unknown()).nullish(),
  transporte: z.object({
    ya_reportado_ese_dia: z.boolean(),
    opciones: z.array(z.object({ id: z.string(), nombre: z.string() })).nullish(),
  }),
});

const assignments = z.object({
  asignaciones: z.array(z.object({
    project_id: z.number(), proyecto: z.string(), cubre_la_fecha: z.boolean().nullish(),
  })).nullish(),
});

const validation = z.object({ se_puede_registrar: z.boolean(), incumplimientos: problems });

const receipt = z.object({
  guardado: z.boolean(),
  incumplimientos: problems,
  rechazado_por_ripor: z.string().nullish(),
  horas_del_dia: z.number().nullish(),
  aviso: z.string().nullish(),
});

const toToolArguments = (report: TimeReport) => ({
  fecha: report.date,
  project_id: report.projectId,
  task_id: report.taskId,
  horas: report.hours,
  descripcion: report.description,
  evidencia: report.evidenceUrl,
  ...(report.transport && { medio_transporte: report.transport }),
});

/** RIPOR a través de su conector, con la sesión del propio usuario. Cada operación abre y cierra el conector. */
export class RiporTimeReporting implements TimeReporting {
  constructor(private readonly config: AppConfig["ripor"]) {}

  getDay(date: IsoDate): Promise<ReportingDay> {
    return this.connect(async (session) => {
      const day = await session.callTool(TOOL.day, { fecha: date }, dayStatus);
      const { asignaciones } = await session.callTool(TOOL.assignments, { fecha: date }, assignments);
      const assignment = asignaciones?.find((candidate) => candidate.cubre_la_fecha);
      return {
        canReport: day.puede_reportar,
        blockers: day.motivos,
        hours: { limit: day.horas.limite_del_dia, reported: day.horas.ya_reportadas, available: day.horas.disponibles },
        reportCount: day.actividades_del_dia?.length ?? 0,
        transport: {
          alreadyReported: day.transporte.ya_reportado_ese_dia,
          options: (day.transporte.opciones ?? []).map(({ id, nombre }) => ({ id, name: nombre })),
        },
        project: assignment ? { id: assignment.project_id, name: assignment.proyecto } : null,
        taskId: this.config.taskId,
      };
    });
  }

  async validate(report: TimeReport): Promise<ReportValidation> {
    const result = await this.connect((session) => session.callTool(TOOL.validate, toToolArguments(report), validation));
    return { accepted: result.se_puede_registrar, problems: result.incumplimientos };
  }

  async register(report: TimeReport): Promise<ReportReceipt> {
    const result = await this.connect((session) => session.callTool(TOOL.register, toToolArguments(report), receipt));
    return {
      saved: result.guardado,
      problems: result.rechazado_por_ripor ? [result.rechazado_por_ripor] : result.incumplimientos,
      totalHours: result.horas_del_dia ?? undefined,
      notice: result.aviso ?? undefined,
    };
  }

  private connect<T>(work: (session: McpSession) => Promise<T>): Promise<T> {
    return McpSession.run(this.config.connectorPath, this.config.timeoutMs, work);
  }
}
