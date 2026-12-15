import { useEffect, useState } from "react";
import type { Team } from "../../core/application/get-team";
import { errorMessage } from "../../core/domain/errors";
import type { Person } from "../../core/domain/work-item";
import { fetchTeam } from "../api/work-items";

const NOBODY: Person[] = [];

/** Personas del equipo de Azure y quien usa la app. */
export function useTeam(): { team: Person[]; me: Person | null; error: string } {
  const [loaded, setLoaded] = useState<Team | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    fetchTeam().then(setLoaded).catch((cause: unknown) => setError(errorMessage(cause)));
  }, []);
  return { team: loaded?.members ?? NOBODY, me: loaded?.me ?? null, error };
}
