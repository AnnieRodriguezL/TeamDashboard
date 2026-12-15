import type { Meeting } from "./meeting";
import { searchable } from "./text";

type TimeSlot = { start: string; end: string };

/**
 * Reuniones que se leen como una sola línea de la jornada:
 * - `parallel`: varias a la misma hora.
 * - `repeated`: la misma, en varios momentos.
 * - `continuous`: dura tanto que otras ocurren dentro de ella.
 */
export type DayBlock = { kind: "single" | "parallel" | "repeated" | "continuous"; titles: string[]; slots: TimeSlot[] };

const groupBy = (meetings: readonly Meeting[], keyOf: (meeting: Meeting) => string): Meeting[][] => {
  const groups = new Map<string, Meeting[]>();
  for (const meeting of meetings) groups.set(keyOf(meeting), [...(groups.get(keyOf(meeting)) ?? []), meeting]);
  return [...groups.values()];
};

const slotOf = ({ start, end }: Meeting): TimeSlot => ({ start, end });
const time = (iso: string) => Date.parse(iso);

const contains = (outer: Meeting, inner: Meeting) =>
  time(outer.start) <= time(inner.start) && time(inner.end) <= time(outer.end)
  && time(outer.end) - time(outer.start) > time(inner.end) - time(inner.start);

/** Bloques de la jornada, por hora de inicio. */
export function dayBlocks(meetings: readonly Meeting[]): DayBlock[] {
  const bySlot = groupBy(meetings, ({ start, end }) => `${time(start)}-${time(end)}`);
  const parallel = bySlot.filter((group) => group.length > 1)
    .map((group): DayBlock => ({ kind: "parallel", titles: group.map(({ title }) => title), slots: [slotOf(group[0])] }));

  const alone = bySlot.filter((group) => group.length === 1).flat();
  const others = groupBy(alone, ({ title }) => searchable(title)).map((group): DayBlock => {
    const [first] = group;
    const isContinuous = meetings.some((meeting) => contains(first, meeting));
    const kind = group.length > 1 ? "repeated" : isContinuous ? "continuous" : "single";
    return { kind, titles: [first.title], slots: group.map(slotOf) };
  });

  return [...parallel, ...others].sort((a, b) => time(a.slots[0].start) - time(b.slots[0].start));
}
