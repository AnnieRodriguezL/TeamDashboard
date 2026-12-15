import type { ReportDay } from "../../../core/application/get-report-day";
import type { Meeting } from "../../../core/domain/meeting";
import { KindBadge, StateBadge } from "../../components/badges";
import { ExternalLink } from "../../components/external-link";
import { MeetingTimeline } from "../../components/meeting-timeline";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardHeader, SectionTitle } from "../../components/ui/card";
import { EmptyState } from "../../components/ui/empty-state";
import { Stat, StatGrid } from "../../components/ui/stat";
import { useConfig } from "../../config";
import type { CalendarStatus } from "../../hooks/use-day";
import { longDate, meetingsRange } from "../../lib/format";

type Props = { reportDay: ReportDay; meetings: Meeting[]; calendar: CalendarStatus; onRefresh: () => void };

/** Lo hecho en el día: tarea diaria, bugs y reuniones. */
export function DaySummary({ reportDay: { date, daily }, meetings, calendar, onRefresh }: Props) {
  const { locale } = useConfig();

  return (
    <Card>
      <CardHeader title="Resumen del día" subtitle={longDate(date, locale)}
        action={<Button variant="secondary" onClick={onRefresh}>Actualizar</Button>} />
      <StatGrid>
        <Stat icon="list" label="Tarea diaria"
          value={daily ? <ExternalLink href={daily.url}>#{daily.id}</ExternalLink> : "Sin crear"}>
          {daily
            ? <><StateBadge state={daily.state} />{daily.hours !== null && <> · {daily.hours} h</>}</>
            : "Se crea con el primer bug del día o al registrar las horas"}
        </Stat>
        <Stat icon="bug" tone="danger" label="Bugs trabajados" value={daily?.bugs.length ?? 0}>registrados en la tarea diaria</Stat>
        <Stat icon="people" label="Reuniones" value={calendar.connected ? meetings.length : "—"}>{calendar.connected ? meetingsRange(meetings, locale) : "Calendar no conectado"}</Stat>
      </StatGrid>
      {daily && <p className="text-[15px]"><ExternalLink href={daily.url}>{daily.title}</ExternalLink></p>}

      <SectionTitle>Bugs trabajados</SectionTitle>
      {daily?.bugs.length ? (
        <ul className="flex flex-col gap-2">
          {daily.bugs.map((bug) => (
            <li key={bug.id} className="flex items-center gap-3 rounded-panel bg-soft px-4 py-3">
              <KindBadge kind="Bug" />
              <span className="min-w-0 flex-1"><ExternalLink href={bug.url}>#{bug.id} {bug.title}</ExternalLink></span>
              <Badge>{bug.taskId ? `Tarea #${bug.taskId}` : "Sin tarea"}</Badge>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState>{daily ? "Sin bugs registrados en la tarea diaria." : "Aún no hay tarea diaria."}</EmptyState>
      )}

      <SectionTitle detail="Google Calendar">Reuniones</SectionTitle>
      <MeetingTimeline meetings={meetings} calendar={calendar} />
    </Card>
  );
}
