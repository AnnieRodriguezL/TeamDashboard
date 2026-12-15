import type { Activity } from "../../../core/application/get-day";
import type { Meeting, ScriptAccess } from "../../../core/domain/meeting";
import { sameLabel } from "../../../core/domain/text";
import type { Person } from "../../../core/domain/work-item";
import { AssigneePicker } from "../../components/assignee-picker";
import { KindBadge, useKindOf } from "../../components/badges";
import { ExternalLink } from "../../components/external-link";
import { Spinner } from "../../components/spinner";
import { Select } from "../../components/ui/input";
import { Cell, HeadCell, Table, TableRow } from "../../components/ui/table";
import { useConfig } from "../../config";
import { clockTime } from "../../lib/format";
import type { useActivityChanges } from "./use-activity-changes";

type Props = {
  activities: Activity[];
  meetings: Meeting[];
  team: Person[];
  directory: ScriptAccess | null;
  changes: ReturnType<typeof useActivityChanges>;
};

/** Reuniones, y bugs y HUs propios con cambio de estado y de persona asignada. */
export function ActivityTable({ activities, meetings, team, directory, changes: { saving, updateState, updateAssignee } }: Props) {
  const kindOf = useKindOf();
  const { locale } = useConfig();

  return (
    <Table head={<><HeadCell>Tipo</HeadCell><HeadCell>Actividad</HeadCell><HeadCell>Detalle</HeadCell><HeadCell>Asignado a</HeadCell></>}>
      {meetings.map((meeting) => (
        <TableRow key={meeting.id}>
          <Cell><KindBadge kind="Reunión" /></Cell>
          <Cell>{meeting.link ? <ExternalLink href={meeting.link}>{meeting.title}</ExternalLink> : meeting.title}</Cell>
          <Cell muted>{clockTime(meeting.start, locale)} – {clockTime(meeting.end, locale)}</Cell>
          <Cell muted>—</Cell>
        </TableRow>
      ))}
      {activities.map((activity) => {
        const isSaving = (field: "state" | "assignee") => saving?.id === activity.id && saving.field === field;
        return (
          <TableRow key={activity.id}>
            <Cell><KindBadge kind={kindOf(activity.type)} /></Cell>
            <Cell><ExternalLink href={activity.url}>#{activity.id} {activity.title}</ExternalLink></Cell>
            <Cell muted>
              <div className="flex min-w-44 flex-col gap-1">
                <StateSelect activity={activity} disabled={!!saving} onChange={(state) => void updateState(activity, state)} />
                {isSaving("state") && <span><Spinner /> Guardando…</span>}
                {activity.changedToday && <span className="font-medium text-brand">cambiado hoy</span>}
              </div>
            </Cell>
            <Cell>
              <AssigneePicker current={activity.assignedTo} team={team} directory={directory}
                busy={isSaving("assignee")} disabled={!!saving} onPick={(person) => void updateAssignee(activity, person)} />
            </Cell>
          </TableRow>
        );
      })}
    </Table>
  );
}

type StateSelectProps = { activity: Activity; disabled: boolean; onChange: (state: string) => void };

function StateSelect({ activity, disabled, onChange }: StateSelectProps) {
  const { selectableStates } = useConfig();
  const current = selectableStates.find((state) => sameLabel(state, activity.state));
  return (
    <Select value={current ?? activity.state} disabled={disabled} aria-label={`Estado de #${activity.id}`}
      onChange={(event) => onChange(event.target.value)}>
      {!current && <option value={activity.state}>{activity.state}</option>}
      {selectableStates.map((state) => <option key={state} value={state}>{state}</option>)}
    </Select>
  );
}
