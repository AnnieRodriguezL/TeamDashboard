import { useEffect, useState } from "react";
import { ImageDropzone } from "../../components/image-dropzone";
import { Spinner } from "../../components/spinner";
import { Alert } from "../../components/ui/alert";
import { Button } from "../../components/ui/button";
import { Field, Hint, Row } from "../../components/ui/field";
import { Input, Textarea } from "../../components/ui/input";
import { useConfig } from "../../config";
import type { DayState } from "../../hooks/use-day";
import type { usePullRequest } from "../../hooks/use-pull-request";
import { longDate } from "../../lib/format";
import type { TaskForm } from "./use-task-form";

/** Aviso cuando se registra en una fecha distinta de hoy. */
export function LateNotice({ day, date, onToday }: { day: DayState["day"]; date: string; onToday: (today: string) => void }) {
  const { locale } = useConfig();
  if (!day || date === day.today) return null;
  return (
    <Alert tone="warning">
      <strong>Registro atrasado:</strong> vas a registrar en el <strong>{longDate(date, locale)}</strong>
      {day.sprint && <> · {day.sprint.name}</>}. La tarea y la tarea diaria quedarán con las fechas y el sprint de ese día.{" "}
      <Button variant="secondary" size="sm" onClick={() => onToday(day.today)}>Volver a hoy</Button>
    </Alert>
  );
}

export function PullRequestField({ source }: { source: ReturnType<typeof usePullRequest> }) {
  return (
    <Row align="end">
      <Field label="PR (id o enlace)" width="grow">
        <Input value={source.reference} onChange={(event) => source.setReference(event.target.value)}
          placeholder="252167 o https://…/pullrequest/252167" />
      </Field>
      {source.loading && <Hint><Spinner /> Cargando PR…</Hint>}
      <Button variant="secondary" onClick={() => void source.reload()} disabled={!source.canReload}>Recargar PR</Button>
    </Row>
  );
}

export function TaskFields({ form }: { form: TaskForm }) {
  return (
    <>
      <Row align="end">
        <Field label="Título" width="grow">
          <Input value={form.title} onChange={(event) => form.setTitle(event.target.value)} />
        </Field>
        <Field label="Horas" width="number">
          <Input type="number" min={0} step={0.25} placeholder="0" value={form.hoursText}
            onChange={(event) => form.setHoursText(event.target.value)} />
        </Field>
      </Row>
      <Field label="Descripción">
        <Textarea value={form.description} onChange={(event) => form.setDescription(event.target.value)}
          placeholder="Se llena con la descripción y las pruebas del PR" />
      </Field>
      <TaskImages files={form.images} onChange={form.setImages} disabled={form.creating} />
    </>
  );
}

function TaskImages({ files, onChange, disabled }: { files: File[]; onChange: (files: File[]) => void; disabled: boolean }) {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    const created = files.map((file) => URL.createObjectURL(file));
    setUrls(created);
    return () => created.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);

  // Las direcciones se crean después del render: hasta entonces la imagen aún no se muestra.
  const images = files.flatMap((file, index) => (urls[index] ? [{ key: String(index), name: file.name, src: urls[index] }] : []));
  return (
    <ImageDropzone label="Agregar imágenes de prueba" images={images} disabled={disabled}
      onAdd={(added) => onChange([...files, ...added])}
      onRemove={(key) => onChange(files.filter((_, index) => String(index) !== key))}>
      Imágenes de prueba (opcional, van a la Discusión de la tarea que se crea)
    </ImageDropzone>
  );
}
