import { useEffect } from "react";
import { createPullRequestTask } from "../../api/work-items";
import { ExternalLink } from "../../components/external-link";
import { BusyLabel } from "../../components/spinner";
import { Alert } from "../../components/ui/alert";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Hint, Row } from "../../components/ui/field";
import { usePullRequest } from "../../hooks/use-pull-request";
import type { TaskTabProps } from "./bug-task-tab";
import { LateNotice, PullRequestField, TaskFields } from "./task-fields";
import { useTaskForm } from "./use-task-form";

/** Tarea para un PR que no tiene work items: cuelga de la HU del sprint y queda enlazada al PR. */
export function PullRequestTaskTab({ day, date, onDateChange }: TaskTabProps) {
  const source = usePullRequest();
  const form = useTaskForm();
  const { pullRequest } = source;
  const { setDescription } = form;
  const linked = pullRequest?.workItems ?? [];

  useEffect(() => {
    if (pullRequest && !pullRequest.workItems.length) setDescription(pullRequest.suggestedDescription);
  }, [pullRequest, setDescription]);

  const create = () => {
    if (!pullRequest) return;
    void form.submit({
      date, today: day?.today,
      create: (request) => createPullRequestTask({ ...request, pullRequestId: pullRequest.id }),
      describe: (task) => [`Asociada al PR: ${task.prUrl}`],
      onCreated: () => source.setReference(""),
    });
  };

  return (
    <Card>
      <LateNotice day={day} date={date} onToday={onDateChange} />
      <Hint>
        Para PRs que no tienen work items: crea una Task bajo la HU del sprint, la asocia al PR, la cierra y la anota en tu tarea diaria.
      </Hint>
      <PullRequestField source={source} />
      {pullRequest && <p><ExternalLink href={pullRequest.url}>PR #{pullRequest.id} {pullRequest.title}</ExternalLink></p>}
      {!!linked.length && (
        <Alert>
          Este PR ya tiene work items asociados ({linked.map((item) => `#${item.id}`).join(", ")}). Usa la pestaña de tarea de bug.
        </Alert>
      )}
      {pullRequest && !linked.length && (
        <>
          <TaskFields form={form} />
          <Row><Button onClick={create} disabled={!form.complete || !day?.sprint || form.creating}>
            <BusyLabel busy={form.creating} busyText="Creando…">{`Crear tarea y asociarla al PR (${form.hours} h)`}</BusyLabel>
          </Button></Row>
        </>
      )}
    </Card>
  );
}
