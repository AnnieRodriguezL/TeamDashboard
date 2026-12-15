import type { Registration } from "../../../core/application/register-day";
import type { TimeReport } from "../../../core/domain/time-report";
import { registerReport, validateReport } from "../../api/report";
import { confirmAction, type Outcome } from "../../lib/alerts";
import { longDate } from "../../lib/format";

type Labels = { project: string; task: string; transport?: string; locale: string };
export type ReportResult = Outcome & { registered: boolean };

const rejected = (problems: string[]): ReportResult => ({ registered: false, problems });

function describeDaily({ daily }: Registration): string[] {
  if (!daily) return [];
  if (daily.kind === "grouped") return [`Ese día está en tu tarea agrupada #${daily.id}: no se modificó.`];
  const action = daily.created ? "creada" : "actualizada";
  return [`Tarea diaria #${daily.id} ${action} con la descripción. Estado: "${daily.state}".`];
}

/** RIPOR valida → el usuario confirma → se guarda. null = el usuario canceló. */
export async function registerWithConfirmation(report: TimeReport, labels: Labels): Promise<ReportResult | null> {
  const validation = await validateReport(report);
  if (!validation.accepted) return rejected(["RIPOR no permite este registro:", ...validation.problems]);

  const confirmed = await confirmAction({
    title: `¿Registrar ${report.hours} h en RIPOR?`,
    details: [
      ["Fecha", longDate(report.date, labels.locale)],
      ["Proyecto", labels.project],
      ["Tarea", labels.task],
      ...(labels.transport ? [["Transporte", labels.transport] as [string, string]] : []),
      ["Evidencia", report.evidenceUrl || "tu tarea diaria de Azure (se crea al registrar)"],
      ["Descripción", ""],
    ],
    body: report.description,
    note: "La descripción también quedará en la tarea diaria de Azure (si no existe, se crea) y la tarea se cerrará. " +
      "Una vez guardado en RIPOR, solo se puede corregir o borrar en su web.",
    confirmText: "Sí, registrar",
  });
  if (!confirmed) return null;

  const registration = await registerReport(report);
  if (!registration.saved)
    return rejected(["RIPOR no guardó el registro:", ...(registration.problems.length ? registration.problems : ["motivo desconocido"])]);
  return {
    registered: true,
    done: [
      `Registradas ${report.hours} h en RIPOR para el ${longDate(report.date, labels.locale)}. ` +
        `Total del día: ${registration.totalHours ?? "?"} h.`,
      ...describeDaily(registration),
      ...(registration.evidenceCount ? [`${registration.evidenceCount} imagen(es) publicadas en su Discusión.`] : []),
    ],
    problems: [...(registration.notice ? [registration.notice] : []), ...registration.warnings],
  };
}
