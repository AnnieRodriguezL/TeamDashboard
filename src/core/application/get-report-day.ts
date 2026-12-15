import { dateIn, workdayOf, type IsoDate, type Workweek } from "../domain/calendar-date";
import type { DailyReport } from "../domain/daily-task";
import { errorMessage } from "../domain/errors";
import type { ReportingDay } from "../domain/time-report";
import type { Clock } from "../ports/clock";
import type { TimeReporting } from "../ports/time-reporting";
import type { DailyTasks } from "./daily-tasks";

export type ReportDay = {
  date: IsoDate;
  /** Horas de la jornada. */
  hours: number;
  daily: DailyReport | null;
  reporting: ReportingDay | null;
  errors: string[];
};

/** Lo necesario para reportar un día: la tarea diaria y el estado en RIPOR. */
export class GetReportDay {
  constructor(
    private readonly dailyTasks: DailyTasks,
    private readonly reporting: TimeReporting,
    private readonly clock: Clock,
    private readonly workweek: Workweek,
    private readonly timeZone: string,
  ) {}

  async execute(requested?: IsoDate): Promise<ReportDay> {
    const date = requested ?? dateIn(this.clock.now(), this.timeZone);
    const errors: string[] = [];
    const orNull = <T>(source: string, promise: Promise<T>): Promise<T | null> =>
      promise.catch((error: unknown) => {
        errors.push(`${source}: ${errorMessage(error)}`);
        return null;
      });
    const [daily, reporting] = await Promise.all([
      orNull("Azure", this.dailyTasks.getReport(date)),
      orNull("RIPOR", this.reporting.getDay(date)),
    ]);
    return { date, hours: workdayOf(date, this.workweek).hours, daily, reporting, errors };
  }
}
