import { useEffect, useState } from "react";
import { errorMessage } from "../../core/domain/errors";
import type { ScriptAccess } from "../../core/domain/meeting";
import { searchPeople, type DirectoryPerson } from "../lib/google-script";

const WAIT_MS = 400;
export const MIN_QUERY_LENGTH = 2;

type Search = { people: DirectoryPerson[]; detail: string; loading: boolean; error: string };
const IDLE: Search = { people: [], detail: "", loading: false, error: "" };

/** Busca en el directorio de la empresa mientras se escribe. */
export function usePeopleSearch(access: ScriptAccess | null, query: string, enabled: boolean): Search {
  const [search, setSearch] = useState<Search>(IDLE);

  useEffect(() => {
    setSearch(IDLE);
    if (!enabled || !access || query.length < MIN_QUERY_LENGTH) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearch({ ...IDLE, loading: true });
      let result: Search;
      try {
        result = { ...IDLE, ...(await searchPeople(access, query)) };
      } catch (error) {
        result = { ...IDLE, error: errorMessage(error) };
      }
      if (!cancelled) setSearch(result);
    }, WAIT_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [access, query, enabled]);

  return search;
}
