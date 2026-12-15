import { useState } from "react";
import { errorMessage } from "../../../core/domain/errors";
import { notificationText, type Recipient } from "../../../core/domain/notification";
import { sameLabel } from "../../../core/domain/text";
import type { Person } from "../../../core/domain/work-item";
import { AssigneePicker } from "../../components/assignee-picker";
import { useKindOf } from "../../components/badges";
import { BusyLabel, LoadingCard } from "../../components/spinner";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Field, FieldGroup, Row } from "../../components/ui/field";
import { Checkbox, Input, Textarea } from "../../components/ui/input";
import { useConfig } from "../../config";
import type { DayState } from "../../hooks/use-day";
import { showOutcome } from "../../lib/alerts";
import { NotifyTable } from "./notify-table";
import { RecipientField } from "./recipient-field";
import { sendNotification } from "./send-notification";

/** Avisa al equipo en Google Chat y, si se quiere, pasa a QA lo notificado. */
export function NotifyTab({ dayState: { day, loading, reload }, team }: { dayState: DayState; team: Person[] }) {
  const config = useConfig();
  const kindOf = useKindOf();
  const [selected, setSelected] = useState<number[]>([]);
  const [action, setAction] = useState(config.notifyActions[0]);
  const [recipient, setRecipient] = useState<Recipient>("");
  const [editedText, setEditedText] = useState<string | null>(null);
  const [toQa, setToQa] = useState(true);
  const [storyAssignee, setStoryAssignee] = useState<Person | null>(null);
  const [sending, setSending] = useState(false);

  // Lo que está en planeación solo se ve en Actividades.
  const items = (day?.activities ?? []).filter((item) => !sameLabel(item.state, config.planningState));
  const chosen = items.filter((item) => selected.includes(item.id));
  const kind = chosen[0] ? kindOf(chosen[0].type) : null;
  const text = editedText
    ?? notificationText({ kind: kind ?? "Bug", items: chosen, action, recipient, hour: new Date().getHours() });
  const asksAssignee = toQa && kind === "HU";
  const ready = !!chosen.length && !!text.trim() && !sending && (!asksAssignee || !!storyAssignee);

  /** Cambiar los datos descarta el texto editado a mano. */
  const regenerating = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setEditedText(null);
  };
  const reset = () => {
    setSelected([]);
    setAction(config.notifyActions[0]);
    setRecipient("");
    setStoryAssignee(null);
    setEditedText(null);
  };

  async function send() {
    if (!ready) return;
    setSending(true);
    try {
      const outcome = await sendNotification({
        text,
        ids: chosen.map((item) => item.id),
        handoff: toQa ? { storyAssignee: (asksAssignee && storyAssignee) || undefined } : undefined,
      });
      reset();
      void showOutcome(outcome);
      if (toQa) void reload();
    } catch (error) {
      void showOutcome({ problems: [errorMessage(error)] }); // se conservan los datos para reintentar
    } finally {
      setSending(false);
    }
  }

  if (loading) return <LoadingCard text="Cargando bugs, HUs y reuniones…" />;
  return (
    <Card>
      <NotifyTable items={items} selected={chosen.map((item) => item.id)} kind={kind} onChange={regenerating(setSelected)} />
      <Row align="start">
        <Field label="Acción" width="auto">
          <Input list="notify-actions" value={action} onChange={(event) => regenerating(setAction)(event.target.value)} />
          <datalist id="notify-actions">{config.notifyActions.map((option) => <option key={option} value={option} />)}</datalist>
        </Field>
        <RecipientField directory={day?.calendarScript ?? null} recipient={recipient} onChange={regenerating(setRecipient)} />
      </Row>
      <Field label="Mensaje (puedes editarlo)">
        <Textarea value={text} onChange={(event) => setEditedText(event.target.value)} />
      </Field>
      <label className="flex cursor-pointer items-start gap-2.5 rounded-panel bg-soft p-4 text-sm text-muted">
        <Checkbox checked={toQa} onChange={(event) => setToQa(event.target.checked)} />
        <span>
          Al enviar, pasar a QA en Azure: estado “{config.deliveredState}”, quitar {config.devTags.join(" / ")} y poner {config.qaTag}
          {" "}(Bug: asignar al “QA Asignado” · HU: etapa → “{config.qaStage}” y asignar a quien elijas)
        </span>
      </label>
      {asksAssignee && (
        <FieldGroup label={`Asignar ${chosen.length > 1 ? `las ${chosen.length} HUs` : "la HU"} en Azure a (obligatorio)`}>
          <AssigneePicker current={storyAssignee} team={team} directory={day?.calendarScript ?? null}
            disabled={sending} onPick={setStoryAssignee} emptyText="Elige una persona…" />
        </FieldGroup>
      )}
      <Row><Button onClick={() => void send()} disabled={!ready}
        title={asksAssignee && !storyAssignee ? "Elige a quién asignar la HU" : undefined}>
        <BusyLabel busy={sending} busyText="Enviando…">{`Enviar a Google Chat (${chosen.length})`}</BusyLabel>
      </Button></Row>
    </Card>
  );
}
