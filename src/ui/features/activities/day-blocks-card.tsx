import { dayBlocks, type DayBlock } from "../../../core/domain/day-blocks";
import type { Meeting } from "../../../core/domain/meeting";
import { CalendarNotice } from "../../components/calendar-notice";
import { Badge, type BadgeTone } from "../../components/ui/badge";
import { Card, CardHeader } from "../../components/ui/card";
import { EmptyState } from "../../components/ui/empty-state";
import { useConfig } from "../../config";
import type { CalendarStatus } from "../../hooks/use-day";
import { duration, shortTime } from "../../lib/format";

/** La jornada en pocas líneas: agrupa las reuniones simultáneas y las que se repiten. */
export function DayBlocksCard({ meetings, calendar }: { meetings: Meeting[]; calendar: CalendarStatus }) {
  return (
    <Card>
      <CardHeader title="Bloques de la jornada" subtitle="Distribución horaria de las reuniones" />
      {!calendar.connected && <CalendarNotice error={calendar.error} />}
      {calendar.connected && !meetings.length && <EmptyState>Sin reuniones este día.</EmptyState>}
      {!!meetings.length && (
        <ul className="flex flex-col gap-2">
          {dayBlocks(meetings).map((block) => <BlockRow key={`${block.slots[0].start}-${block.titles[0]}`} block={block} />)}
        </ul>
      )}
    </Card>
  );
}

const TONES: Record<DayBlock["kind"], BadgeTone> = { single: "neutral", continuous: "brand", parallel: "story", repeated: "success" };

function tagOf({ kind, titles, slots }: DayBlock): string {
  if (kind === "parallel") return `${titles.length} en paralelo`;
  if (kind === "repeated") return `${slots.length} veces`;
  return kind === "continuous" ? "Continua" : duration(slots[0].start, slots[0].end);
}

function BlockRow({ block }: { block: DayBlock }) {
  const { locale } = useConfig();
  const { kind, slots, titles } = block;
  const time = kind === "repeated"
    ? slots.map(({ start }) => shortTime(start, locale)).join(" y ")
    : `${shortTime(slots[0].start, locale)} – ${shortTime(slots[0].end, locale)}`;
  const title = titles.join(" · ");
  return (
    <li className="flex items-center gap-3 rounded-control bg-soft px-3 py-2">
      <span className="w-26 shrink-0 text-sm font-semibold text-brand-strong tabular-nums">{time}</span>
      <span className="min-w-0 flex-1 truncate text-sm" title={title}>{title}</span>
      <Badge tone={TONES[kind]}>{tagOf(block)}</Badge>
    </li>
  );
}
