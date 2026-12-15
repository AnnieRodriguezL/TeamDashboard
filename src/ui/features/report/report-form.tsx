import { useState } from "react";
import type { ReportDay } from "../../../core/application/get-report-day";
import { summarizeDay } from "../../../core/domain/day-summary";
import { errorMessage } from "../../../core/domain/errors";
import type { Meeting } from "../../../core/domain/meeting";
import { missingRequirements, type ReportingDay, type TimeReport } from "../../../core/domain/time-report";
import { BusyLabel } from "../../components/spinner";
import { Alert } from "../../components/ui/alert";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardHeader } from "../../components/ui/card";
import { Field, Hint, Row } from "../../components/ui/field";
import { Input, Select, Textarea } from "../../components/ui/input";
import { useConfig } from "../../config";
import { useStoredState } from "../../hooks/use-stored-state";
import { showOutcome } from "../../lib/alerts";
import { clockTime } from "../../lib/format";
import { DayEvidence } from "./day-evidence";
import { registerWithConfirmation } from "./register-report";

const TRANSPORT_KEY = "riport-transporte";

type Props = { reportDay: ReportDay; meetings: Meeting[]; onRegistered: () => void };

/** Registro de las horas en RIPOR. Se vuelve a montar con cada carga del día, así parte de los datos nuevos. */
export function ReportForm({ reportDay: { date, hours: workdayHours, daily, reporting }, meetings, onRegistered }: Props) {
  const { locale, report: rules } = useConfig();
  const available = reporting?.hours.available ?? workdayHours;
  const [hoursText, setHoursText] = useState(String(Math.min(workdayHours, available)));
  const [evidenceUrl, setEvidenceUrl] = useState(daily?.url ?? "");
  const [editedText, setEditedText] = useState<string | null>(null);
  const [transport, setTransport] = useStoredState(TRANSPORT_KEY, rules.defaultTransport);
  const [sending, setSending] = useState(false);

  const text = editedText ?? summarizeDay(date, meetings, daily, (iso) => clockTime(iso, locale));
  const asksTransport = !!reporting && !reporting.transport.alreadyReported;
  const report: TimeReport = {
    date,
    projectId: reporting?.project?.id ?? 0,
    taskId: reporting?.taskId ?? 0,
    hours: Number(hoursText) || 0,
    description: text.trim(),
    evidenceUrl: evidenceUrl.trim(),
    transport: asksTransport ? transport : undefined,
  };
  const missing = missingRequirements(report, rules);

  async function send() {
    if (!reporting?.project || sending) return;
    setSending(true);
    try {
      const result = await registerWithConfirmation(report, {
        locale,
        project: reporting.project.name,
        task: rules.taskName,
        transport: asksTransport ? reporting.transport.options.find((option) => option.id === transport)?.name : undefined,
      });
      if (!result) return;
      void showOutcome(result);
      if (result.registered) onRegistered();
    } catch (error) {
      void showOutcome({ problems: [errorMessage(error)] });
    } finally {
      setSending(false);
    }
  }

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    void showOutcome({ done: ["Resumen copiado al portapapeles"] });
  };

  return (
    <Card>
      <CardHeader title="Registro para Riport"
        subtitle="Antes de guardar, RIPOR valida el registro y te muestra un resumen para confirmar." />
      {reporting ? <ReportingStatus reporting={reporting} /> : (
        <Alert>
          No se pudo consultar RIPOR. Revisa que hayas iniciado sesión: en PowerShell ejecuta{" "}
          <code>node &quot;$HOME\ripor-mcp.mjs&quot; login</code>.
        </Alert>
      )}
      <Row align="end">
        <Field label="Horas" width="number">
          <Input type="number" min={rules.minHours} step={0.25} value={hoursText} onChange={(event) => setHoursText(event.target.value)} />
        </Field>
        {asksTransport && <TransportSelect reporting={reporting} value={transport} onChange={setTransport} />}
        {reporting?.transport.alreadyReported && <Hint>Transporte ya reportado este día</Hint>}
      </Row>
      <Field label="Evidencia (enlace)">
        <Input value={evidenceUrl} onChange={(event) => setEvidenceUrl(event.target.value)}
          placeholder="Vacío = tu tarea diaria de Azure; si no existe, se crea al registrar" />
      </Field>
      <DayEvidence date={date} disabled={sending} />
      <Field label={`Descripción de lo realizado (puedes editarla) · ${report.description.length} caracteres`}>
        <Textarea height="lg" value={text} onChange={(event) => setEditedText(event.target.value)} />
      </Field>
      {!!reporting?.canReport && !!missing.length && <Alert>Falta: {missing.join(", ")}.</Alert>}
      <Row>
        <Button onClick={() => void send()} disabled={!reporting?.canReport || !!missing.length || sending}>
          <BusyLabel busy={sending} busyText="Enviando…">{`Enviar ${report.hours} h a Riport`}</BusyLabel>
        </Button>
        <Button variant="secondary" onClick={() => void copy()}>Copiar resumen</Button>
      </Row>
    </Card>
  );
}

function ReportingStatus({ reporting: { project, hours, canReport, blockers, reportCount } }: { reporting: ReportingDay }) {
  const { report } = useConfig();
  const free = hours.available > 0;
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-2 rounded-panel bg-soft px-5 py-4">
      <span><span className="text-muted">Proyecto:</span> {project?.name ?? "— sin asignación para esta fecha"}</span>
      <span><span className="text-muted">Tarea:</span> {report.taskName}</span>
      <span>
        <span className="text-muted">Horas del día:</span> {hours.reported} / {hours.limit} h{" "}
        <Badge tone={free ? "brand" : "success"}>{free ? `${hours.available} h disponibles` : "Día completo"}</Badge>
      </span>
      {!canReport && <span className="text-danger">No se puede reportar: {blockers.join(" · ")}</span>}
      {!!reportCount && <span className="text-muted">Ya hay {reportCount} registro(s) este día en RIPOR.</span>}
    </div>
  );
}

type TransportProps = { reporting: ReportingDay; value: string; onChange: (id: string) => void };

function TransportSelect({ reporting, value, onChange }: TransportProps) {
  const { report } = useConfig();
  const isFavorite = ({ id }: { id: string }) => report.favoriteTransports.includes(id);
  const { options } = reporting.transport;
  const groups = [
    { label: "Habituales", options: options.filter(isFavorite) },
    { label: "Otros", options: options.filter((option) => !isFavorite(option)) },
  ];
  return (
    <Field label="Medio de transporte" width="auto">
      <Select value={value} onChange={(event) => onChange(event.target.value)}>
        {groups.map((group) => (
          <optgroup key={group.label} label={group.label}>
            {group.options.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
          </optgroup>
        ))}
      </Select>
    </Field>
  );
}
