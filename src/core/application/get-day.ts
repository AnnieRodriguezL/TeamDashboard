import { dateIn, type IsoDate } from "../domain/calendar-date";
import { errorMessage } from "../domain/errors";
import type { Meeting, ScriptAccess } from "../domain/meeting";
import type { Sprint } from "../domain/sprint";
import { isVisibleActivity, type Person, type ProcessPolicy } from "../domain/work-item";
import type { Calendar } from "../ports/calendar";
import type { Clock } from "../ports/clock";
import type { WorkItemReader } from "../ports/work-items";
import type { SprintResolver } from "./sprint-resolver";

export type Activity = {
  id: number; url: string; type: string; title: string; state: string; changedToday: boolean; assignedTo: Person | null;
};

export type Day = {
  date: IsoDate;
  today: IsoDate;
  calendarConnected: boolean;
  calendarScript: ScriptAccess | null;
  meetings: Meeting[];
  activities: Activity[];
  sprint: Sprint | null;
  errors: string[];
};

/** Reuniones, bugs/HUs y sprint de una fecha. Si una fuente falla, las demás se muestran igual. */
export class GetDay {
  constructor(
    private readonly reader: WorkItemReader,
    private readonly sprints: SprintResolver,
    private readonly calendar: Calendar,
    private readonly clock: Clock,
    private readonly policy: ProcessPolicy,
    private readonly timeZone: string,
  ) {}

  async execute(requested?: IsoDate): Promise<Day> {
    const today = dateIn(this.clock.now(), this.timeZone);
    const date = requested ?? today;
    const errors: string[] = [];
    const orElse = <T>(promise: Promise<T>, fallback: T): Promise<T> =>
      promise.catch((error: unknown) => {
        errors.push(errorMessage(error));
        return fallback;
      });

    const [meetings, activities, sprint] = await Promise.all([
      orElse(this.calendar.listMeetings(date), null),
      orElse(this.listActivities(date), []),
      orElse(this.sprints.find(date), null),
    ]);
    return {
      date, today, activities, sprint, errors,
      meetings: meetings ?? [],
      calendarConnected: meetings !== null,
      calendarScript: this.calendar.browserAccess(),
    };
  }

  private async listActivities(date: IsoDate): Promise<Activity[]> {
    const items = await this.reader.listAssigned(this.policy.activityTypes);
    return items
      .filter((item) => isVisibleActivity(item, this.policy))
      .map((item) => ({ ...item, changedToday: dateIn(new Date(item.changedDate), this.timeZone) === date }))
      .sort((a, b) => Number(b.changedToday) - Number(a.changedToday) || b.changedDate.localeCompare(a.changedDate))
      .map(({ id, url, type, title, state, changedToday, assignedTo }) => ({ id, url, type, title, state, changedToday, assignedTo }));
  }
}
