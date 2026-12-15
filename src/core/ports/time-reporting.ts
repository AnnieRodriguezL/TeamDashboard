import type { IsoDate } from "../domain/calendar-date";
import type { ReportReceipt, ReportValidation, ReportingDay, TimeReport } from "../domain/time-report";

export interface TimeReporting {
  getDay(date: IsoDate): Promise<ReportingDay>;
  /** Valida sin guardar. */
  validate(report: TimeReport): Promise<ReportValidation>;
  /** Guarda. No se puede deshacer desde la app. */
  register(report: TimeReport): Promise<ReportReceipt>;
}
