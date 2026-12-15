import { useEffect, useState } from "react";
import { errorMessage } from "../../../core/domain/errors";
import { fetchDocument } from "../../api/documents";
import { Markdown } from "../../components/markdown";
import { Spinner } from "../../components/spinner";
import { Alert } from "../../components/ui/alert";
import { Card } from "../../components/ui/card";
import { Tabs } from "../../components/ui/tabs";
import { useConfig } from "../../config";

/** Documentos del proyecto. Se vuelven a leer cada vez que se abren. */
export function DocsTab() {
  const { documents } = useConfig();
  const [selected, setSelected] = useState(documents[0].id);
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setText(null);
    setError("");
    fetchDocument(selected)
      .then((content) => { if (!cancelled) setText(content); })
      .catch((cause: unknown) => { if (!cancelled) setError(errorMessage(cause)); });
    return () => { cancelled = true; };
  }, [selected]);

  return (
    <Card>
      <Tabs label="Documentos" options={documents} value={selected} onChange={setSelected} />
      {error && <Alert>{error}</Alert>}
      {!error && text === null && <p className="text-muted"><Spinner /> Cargando documentación…</p>}
      {text !== null && <Markdown source={text} />}
    </Card>
  );
}
