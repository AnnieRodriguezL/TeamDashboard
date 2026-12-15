import { isIsoDate, type IsoDate } from "./calendar-date";
import { validationError } from "./errors";

export type TimeReport = {
  date: IsoDate;
  projectId: number;
  taskId: number;
  hours: number;
  description: string;
  /** Vacío = la tarea diaria, que se crea al registrar si aún no existe. */
  evidenceUrl: string;
  transport?: string;
};

export type TransportOption = { id: string; name: string };

/** Estado de un día en el sistema de reporte de horas. */
export type ReportingDay = {
  canReport: boolean;
  blockers: string[];
  hours: { limit: number; reported: number; available: number };
  reportCount: number;
  transport: { alreadyReported: boolean; options: TransportOption[] };
  project: { id: number; name: string } | null;
  taskId: number;
};

export type ReportValidation = { accepted: boolean; problems: string[] };

export type ReportReceipt = { saved: boolean; problems: string[]; totalHours?: number; notice?: string };

export type ReportLimits = { minHours: number; minDescriptionLength: number };

const isWebUrl = (value: string) => /^https?:\/\//.test(value);

/** Requisitos que aún no cumple el reporte. Vacío = completo. */
export function missingRequirements(report: TimeReport, limits: ReportLimits): string[] {
  const checks: [boolean, string][] = [
    [isIsoDate(report.date), "fecha"],
    [report.projectId > 0, "proyecto"],
    [report.taskId > 0, "tarea"],
    [report.hours >= limits.minHours, `horas (mínimo ${limits.minHours})`],
    [report.description.length >= limits.minDescriptionLength, `descripción (mínimo ${limits.minDescriptionLength} caracteres)`],
    [!report.evidenceUrl || isWebUrl(report.evidenceUrl), "evidencia (debe ser un enlace http/https)"],
  ];
  return checks.filter(([met]) => !met).map(([, name]) => name);
}

export function assertComplete(report: TimeReport, limits: ReportLimits): void {
  const missing = missingRequirements(report, limits);
  if (missing.length) throw validationError(`Revisa: ${missing.join(", ")}`);
}
