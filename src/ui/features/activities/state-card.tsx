import type { Activity } from "../../../core/application/get-day";
import { Button } from "../../components/ui/button";
import { Card, CardHeader } from "../../components/ui/card";
import { EmptyState } from "../../components/ui/empty-state";
import { Progress } from "../../components/ui/progress";
import { plural } from "../../lib/format";
import { groupByState } from "./group-by-state";

/** Cuántos bugs y HUs hay en cada estado. */
export function StateCard({ activities, onNotify }: { activities: Activity[]; onNotify: () => void }) {
  const total = activities.length;
  const changed = activities.filter(({ changedToday }) => changedToday).length;
  return (
    <Card>
      <CardHeader title="Estado de bugs y HUs" subtitle="Azure DevOps · a mi cargo" />
      {!total && <EmptyState>Sin bugs ni HUs para este día.</EmptyState>}
      <ul className="flex flex-col gap-4">
        {groupByState(activities).map(({ state, items }) => (
          <li key={state} className="flex flex-col gap-1.5">
            <div className="flex justify-between gap-3 text-sm">
              <span>{state}</span>
              <span className="font-semibold tabular-nums">{items.length} ({Math.round((items.length / total) * 100)}%)</span>
            </div>
            <Progress label={state} value={items.length} max={total} />
          </li>
        ))}
      </ul>
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3">
        <span className="text-sm text-muted">{plural(changed, "actualizado", "actualizados")} en el día</span>
        <Button variant="ghost" size="sm" onClick={onNotify}>Notificar estado →</Button>
      </div>
    </Card>
  );
}
