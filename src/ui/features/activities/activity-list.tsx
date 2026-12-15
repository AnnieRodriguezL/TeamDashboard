import { useState } from "react";
import type { Activity } from "../../../core/application/get-day";
import type { Meeting, ScriptAccess } from "../../../core/domain/meeting";
import { searchable } from "../../../core/domain/text";
import type { Person } from "../../../core/domain/work-item";
import { useKindOf } from "../../components/badges";
import { Card } from "../../components/ui/card";
import { EmptyState } from "../../components/ui/empty-state";
import { SearchInput } from "../../components/ui/input";
import { Tabs } from "../../components/ui/tabs";
import { ActivityTable } from "./activity-table";
import type { useActivityChanges } from "./use-activity-changes";

type Filter = "all" | "meetings" | "bugs" | "stories";

type Props = {
  activities: Activity[];
  meetings: Meeting[];
  team: Person[];
  directory: ScriptAccess | null;
  changes: ReturnType<typeof useActivityChanges>;
};

/** Reuniones, bugs y HUs del día, con filtro por tipo y búsqueda por texto o id. */
export function ActivityList({ activities, meetings, ...table }: Props) {
  const kindOf = useKindOf();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const bugs = activities.filter(({ type }) => kindOf(type) === "Bug");
  const stories = activities.filter(({ type }) => kindOf(type) === "HU");
  const words = searchable(query).split(/\s+/).filter(Boolean);
  const matches = (text: string) => words.every((word) => searchable(text).includes(word));

  const items = { all: activities, meetings: [], bugs, stories }[filter].filter(({ id, title }) => matches(`#${id} ${title}`));
  const shownMeetings = (filter === "all" || filter === "meetings" ? meetings : []).filter(({ title }) => matches(title));

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs label="Filtrar actividades" value={filter} onChange={setFilter} options={[
          { id: "all", label: `Todas (${meetings.length + activities.length})` },
          { id: "meetings", label: `Reuniones (${meetings.length})` },
          { id: "bugs", label: `Bugs (${bugs.length})` },
          { id: "stories", label: `HUs (${stories.length})` },
        ]} />
        <SearchInput value={query} onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar actividad o ID…" aria-label="Buscar actividad o ID" />
      </div>
      {items.length || shownMeetings.length
        ? <ActivityTable activities={items} meetings={shownMeetings} {...table} />
        : <EmptyState>{query ? `Nada coincide con “${query}”.` : "Nada para mostrar en este día."}</EmptyState>}
    </Card>
  );
}
