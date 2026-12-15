import type { Activity } from "../../../core/application/get-day";

export type StateGroup = { state: string; items: Activity[] };

/** Actividades por estado, en el orden del proceso: los estados empiezan por su número ("1. En Planeacion"). */
export function groupByState(activities: readonly Activity[]): StateGroup[] {
  const groups = new Map<string, Activity[]>();
  for (const activity of activities) groups.set(activity.state, [...(groups.get(activity.state) ?? []), activity]);
  return [...groups]
    .map(([state, items]) => ({ state, items }))
    .sort((a, b) => a.state.localeCompare(b.state, undefined, { numeric: true }));
}
