import { LoadingCard } from "../../components/spinner";
import { Alert } from "../../components/ui/alert";
import type { DayState } from "../../hooks/use-day";
import { DaySummary } from "./day-summary";
import { ReportForm } from "./report-form";
import { useReportDay } from "../../hooks/use-report-day";

/** Resumen del día y registro de las horas en RIPOR. */
export function ReportTab({ dayState, date, active }: { dayState: DayState; date: string; active: boolean }) {
  const { reportDay, error, loading, reload } = useReportDay(date, active);
  // Al cambiar de fecha, las reuniones pueden llegar después: no se mezclan con las del día anterior.
  const waitingMeetings = dayState.loading && dayState.day?.date !== date;
  if (loading || waitingMeetings) return <LoadingCard text="Consultando la tarea diaria y las reuniones…" />;
  return (
    <div className="flex flex-col gap-5">
      {error && <Alert>{error}</Alert>}
      {reportDay && (
        <>
          {reportDay.errors.map((message) => <Alert key={message}>{message}</Alert>)}
          <div className="grid items-start gap-5 2xl:grid-cols-2">
            <DaySummary reportDay={reportDay} meetings={dayState.meetings} calendar={dayState.calendar} onRefresh={() => void reload()} />
            <ReportForm reportDay={reportDay} meetings={dayState.meetings} onRegistered={() => void reload()} />
          </div>
        </>
      )}
    </div>
  );
}
