import { useCallback, useEffect, useRef, useState } from "react";
import type { PullRequestDetails } from "../../core/application/get-pull-request";
import { errorMessage } from "../../core/domain/errors";
import { parsePullRequestId } from "../../core/domain/pull-request";
import { fetchPullRequest } from "../api/work-items";
import { showOutcome } from "../lib/alerts";

const WAIT_MS = 600;

/** PR escrito por el usuario (id o enlace), cargado solo al dejar de escribir. */
export function usePullRequest() {
  const [reference, setReference] = useState("");
  const [pullRequest, setPullRequest] = useState<PullRequestDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const latest = useRef(0);
  const id = parsePullRequestId(reference);

  const reload = useCallback(async () => {
    if (!id) return;
    const request = ++latest.current;
    setLoading(true);
    try {
      const details = await fetchPullRequest(id);
      if (request === latest.current) setPullRequest(details);
    } catch (error) {
      if (request === latest.current) void showOutcome({ problems: [errorMessage(error)] });
    } finally {
      if (request === latest.current) setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    latest.current++; // invalida la carga del PR anterior
    setPullRequest(null);
    setLoading(false);
    if (!id) return;
    const timer = setTimeout(() => void reload(), WAIT_MS);
    return () => clearTimeout(timer);
  }, [id, reload]);

  return { reference, setReference, pullRequest, loading, reload, canReload: !!id && !loading };
}
