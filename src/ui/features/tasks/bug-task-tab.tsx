import { useEffect, useState } from "react";
import type { Day } from "../../../core/application/get-day";
import { createBugTask } from "../../api/work-items";
import { KindBadge, StateBadge, useKindOf } from "../../components/badges";
import { BusyLabel } from "../../components/spinner";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { FieldGroup, Hint, Row } from "../../components/ui/field";
import { Select } from "../../components/ui/input";
import { usePullRequest } from "../../hooks/use-pull-request";
import { showOutcome } from "../../lib/alerts";
import { LateNotice, PullRequestField, TaskFields } from "./task-fields";
import { useTaskForm } from "./use-task-form";

export type TaskTabProps = { day: Day | null; date: string; onDateChange: (date: string) => void };

/** Tarea que documenta la solución de un bug, a partir de su PR. */
export function BugTaskTab({ day, date, onDateChange }: TaskTabProps) {
  const source = usePullRequest();
  const form = useTaskForm();
  const kindOf = useKindOf();
  const [parentId, setParentId] = useState<number | null>(null);
  const { pullRequest } = source;
  const { setDescription } = form;
  const candidates = pullRequest?.workItems ?? [];
  const parent = candidates.find((item) => item.id === parentId);

  useEffect(() => {
    setParentId(pullRequest?.workItems[0]?.id ?? null);
    if (!pullRequest) return;
    setDescription(pullRequest.suggestedDescription);
    const problems = [
      !pullRequest.workItems.length && `El PR #${pullRequest.id} no tiene work items asociados.`,
      !pullRequest.followsTemplate && `El PR #${pullRequest.id} no tiene las secciones de descripción ni de pruebas de la plantilla.`,
    ].filter((problem) => problem !== false);
    void showOutcome({ problems });
  }, [pullRequest, setDescription]);

  const create = () => {
    if (!parentId) return;
    void form.submit({
      date, today: day?.today,
      create: (request) => createBugTask({ ...request, parentId }),
      onCreated: () => source.setReference(""),
    });
  };

  return (
    <Card>
      <LateNotice day={day} date={date} onToday={onDateChange} />
      <PullRequestField source={source} />
      <FieldGroup label="Padre (work item asociado al PR)">
      {candidates.length > 1 && (
        <Select aria-label="Padre" value={parentId ?? ""} onChange={(event) => setParentId(Number(event.target.value))}>
          {candidates.map((item) => <option key={item.id} value={item.id}>#{item.id} [{item.type}] {item.title} ({item.state})</option>)}
        </Select>
      )}
      {candidates.length === 1 && parent && (
        <p><KindBadge kind={kindOf(parent.type)} /> #{parent.id} {parent.title} <StateBadge state={parent.state} /></p>
      )}
      {!candidates.length && <Hint>Pon el PR para tomar el bug asociado.</Hint>}
      </FieldGroup>
      <TaskFields form={form} />
      <Row><Button onClick={create} disabled={!parentId || !form.complete || !day?.sprint || form.creating}>
        <BusyLabel busy={form.creating} busyText="Creando…">{`Crear tarea (${form.hours} h)`}</BusyLabel>
      </Button></Row>
    </Card>
  );
}
