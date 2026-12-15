import type { ReportDay } from "../../core/application/get-report-day";
import type { Registration } from "../../core/application/register-day";
import type { ReportValidation, TimeReport } from "../../core/domain/time-report";
import { http } from "./http";

export const fetchReportDay = async (date: string): Promise<ReportDay> =>
  (await http.get<ReportDay>("/riport", { params: { date } })).data;

/** Pregunta a RIPOR si aceptaría el registro. No guarda. */
export const validateReport = async (report: TimeReport): Promise<ReportValidation> =>
  (await http.post<ReportValidation>("/riport", { report, confirmed: false })).data;

/** Guarda en RIPOR. Solo tras la confirmación del usuario. */
export const registerReport = async (report: TimeReport): Promise<Registration> =>
  (await http.post<Registration>("/riport", { report, confirmed: true })).data;
