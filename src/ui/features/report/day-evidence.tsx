import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "../../../core/domain/errors";
import type { StoredImage } from "../../../core/domain/evidence";
import { addDayImages, dayImageUrl, listDayImages, removeDayImage } from "../../api/evidence";
import { ImageDropzone } from "../../components/image-dropzone";
import { Spinner } from "../../components/spinner";
import { Alert } from "../../components/ui/alert";
import { useConfig } from "../../config";
import { longDate } from "../../lib/format";

/** Imágenes del día. Se guardan al agregarlas, así no se pierden al recargar o cerrar la app. */
export function DayEvidence({ date, disabled }: { date: string; disabled: boolean }) {
  const { locale } = useConfig();
  const [files, setFiles] = useState<StoredImage[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = useCallback(async (request: Promise<StoredImage[]>) => {
    setBusy(true);
    setError("");
    try {
      setFiles(await request);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => { void run(listDayImages(date)); }, [date, run]);

  const images = files.map(({ name }) => ({ key: name, name, src: dayImageUrl(date, name), href: dayImageUrl(date, name) }));
  return (
    <>
      <ImageDropzone label="Agregar imágenes de prueba del día" images={images} disabled={disabled || busy}
        onAdd={(added) => void run(addDayImages(date, added))} onRemove={(name) => void run(removeDayImage(date, name))}>
        Imágenes de prueba del {longDate(date, locale)} ({files.length}) · se guardan en la app durante el día y van a la
        Discusión de la tarea diaria al registrar en RIPOR {busy && <Spinner />}
      </ImageDropzone>
      {error && <Alert>{error}</Alert>}
    </>
  );
}
