import type { Activity } from "../../../core/application/get-day";
import type { Meeting } from "../../../core/domain/meeting";
import type { ReportingDay } from "../../../core/domain/time-report";
import { useKindOf } from "../../components/badges";
import { Spinner } from "../../components/spinner";
import { Stat, StatGrid } from "../../components/ui/stat";
import { useConfig } from "../../config";
import type { CalendarStatus } from "../../hooks/use-day";
import { meetingsRange, plural, stateName } from "../../lib/format";
import { groupByState } from "./group-by-state";

type Props = {
  activities: Activity[];
  meetings: Meeting[];
  calendar: CalendarStatus;
  /** Horas en RIPOR; null mientras carga o si no respondió. */
  hours: ReportingDay["hours"] | null;
  hoursLoading: boolean;
};

/** Indicadores del día. */
export function ActivityStats({ activities, meetings, calendar, hours, hoursLoading }: Props) {
  const { locale } = useConfig();
  const kindOf = useKindOf();
  const bugs = activities.filter(({ type }) => kindOf(type) === "Bug").length;
  const stories = activities.length - bugs;
  const summary = [
    !!meetings.length && plural(meetings.length, "reunión", "reuniones"),
    !!bugs && plural(bugs, "bug", "bugs"),
    !!stories && plural(stories, "HU", "HUs"),
  ].filter(Boolean).join(" · ");

  return (
    <StatGrid>
      <Stat icon="list" label="Actividades del día" value={meetings.length + activities.length}>{summary || "nada por ahora"}</Stat>
      <Stat icon="people" label="Reuniones programadas" value={calendar.connected ? meetings.length : "—"}>
        {calendar.connected ? meetingsRange(meetings, locale) : "Calendar no conectado"}
      </Stat>
      <Stat icon="bug" tone="danger" label="Bugs y HUs a mi cargo" value={activities.length}>
        {groupByState(activities).map(({ state, items }) => `${items.length} ${stateName(state)}`).join(" · ") || "sin pendientes"}
      </Stat>
      <Stat icon="clock" tone="success" label="Horas en Riport" value={hours ? `${hours.reported} h` : hoursLoading ? <Spinner /> : "—"}
        progress={hours ? { value: hours.reported, max: hours.limit } : undefined}>
        {hours && `Meta: ${hours.limit} h`}
        {!hours && (hoursLoading ? "Consultando RIPOR…" : "RIPOR no respondió")}
      </Stat>
    </StatGrid>
  );
}
