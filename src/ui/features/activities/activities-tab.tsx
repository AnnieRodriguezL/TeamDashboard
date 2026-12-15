import type { Person } from "../../../core/domain/work-item";
import { LoadingCard } from "../../components/spinner";
import { Alert } from "../../components/ui/alert";
import type { DayState } from "../../hooks/use-day";
import { useReportDay } from "../../hooks/use-report-day";
import { ActivityList } from "./activity-list";
import { ActivityStats } from "./activity-stats";
import { DayBlocksCard } from "./day-blocks-card";
import { StateCard } from "./state-card";
import { useActivityChanges } from "./use-activity-changes";

type Props = {
  dayState: DayState;
  date: string;
  team: Person[];
  teamError: string;
  active: boolean;
  onNotify: () => void;
};

/** Panel del día: indicadores, jornada, avance por estado y la lista de actividades. */
export function ActivitiesTab({ dayState, date, team, teamError, active, onNotify }: Props) {
  const { day, meetings, calendar, loading, reload } = dayState;
  const changes = useActivityChanges(reload);
  const report = useReportDay(date, active); // RIPOR tarda más: el panel se muestra sin esperarlo
  if (loading) return <LoadingCard text="Cargando bugs, HUs y reuniones…" />;
  if (!day) return null;

  return (
    <div className="flex flex-col gap-5">
      {teamError && <Alert>No se pudo cargar el equipo de Azure: {teamError}</Alert>}
      <ActivityStats activities={day.activities} meetings={meetings} calendar={calendar}
        hours={report.reportDay?.reporting?.hours ?? null} hoursLoading={report.loading} />
      <div className="grid gap-5 xl:grid-cols-[3fr_2fr]">
        <DayBlocksCard meetings={meetings} calendar={calendar} />
        <StateCard activities={day.activities} onNotify={onNotify} />
      </div>
      <ActivityList activities={day.activities} meetings={meetings} team={team} directory={day.calendarScript} changes={changes} />
    </div>
  );
}
