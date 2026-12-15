import type { Meeting } from "../../core/domain/meeting";
import { useConfig } from "../config";
import type { CalendarStatus } from "../hooks/use-day";
import { cx } from "../lib/cx";
import { clockTime, duration } from "../lib/format";
import { CalendarNotice } from "./calendar-notice";
import { ExternalLink } from "./external-link";
import { Badge } from "./ui/badge";
import { EmptyState } from "./ui/empty-state";

type Progress = "past" | "live" | "next";

function progressOf({ start, end }: Meeting): Progress {
  const now = Date.now();
  if (now >= Date.parse(end)) return "past";
  return now >= Date.parse(start) ? "live" : "next";
}

const ITEM: Record<Progress, string> = { past: "opacity-60", live: "font-semibold", next: "" };
const DOT: Record<Progress, string> = {
  past: "border-muted bg-muted",
  live: "border-leaf bg-leaf-soft ring-4 ring-leaf-soft",
  next: "border-brand bg-surface",
};

/** Reuniones del día en orden, con la que está en curso resaltada. */
export function MeetingTimeline({ meetings, calendar }: { meetings: Meeting[]; calendar: CalendarStatus }) {
  if (!calendar.connected)
    return <CalendarNotice error={calendar.error} />;
  if (!meetings.length) return <EmptyState>Sin reuniones este día.</EmptyState>;
  return <ol>{meetings.map((meeting) => <TimelineItem key={meeting.id} meeting={meeting} />)}</ol>;
}

function TimelineItem({ meeting }: { meeting: Meeting }) {
  const { locale } = useConfig();
  const progress = progressOf(meeting);
  return (
    <li className={cx("group grid grid-cols-[84px_16px_1fr] gap-x-3.5", ITEM[progress])}>
      <div className="flex flex-col text-right text-[15px] font-semibold tabular-nums">
        {clockTime(meeting.start, locale)}
        <small className="text-[13px] font-normal text-muted">{clockTime(meeting.end, locale)}</small>
      </div>
      <div className="flex flex-col items-center" aria-hidden>
        <span className={cx("mt-1 size-4 shrink-0 rounded-full border-3", DOT[progress])} />
        <span className="my-1 w-0.5 flex-1 bg-line group-last:hidden" />
      </div>
      <div className="flex min-w-0 flex-col items-start gap-1 pb-5 group-last:pb-0">
        <span className="wrap-anywhere">{meeting.link ? <ExternalLink href={meeting.link}>{meeting.title}</ExternalLink> : meeting.title}</span>
        <span className="flex items-center gap-2 text-sm font-normal text-muted">
          {duration(meeting.start, meeting.end)}
          {progress === "live" && <Badge tone="success">En curso</Badge>}
        </span>
      </div>
    </li>
  );
}
