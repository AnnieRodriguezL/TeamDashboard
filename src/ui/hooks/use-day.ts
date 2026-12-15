import { useCallback, useEffect, useRef, useState } from "react";
import type { Day } from "../../core/application/get-day";
import { errorMessage } from "../../core/domain/errors";
import type { Meeting } from "../../core/domain/meeting";
import { fetchDay } from "../api/work-items";
import { fetchMeetings } from "../lib/google-script";

export type CalendarStatus = { connected: boolean; error: string };
export type DayState = {
  day: Day | null;
  meetings: Meeting[];
  calendar: CalendarStatus;
  error: string;
  loading: boolean;
  reload: () => Promise<void>;
};

type Loaded = Pick<DayState, "day" | "meetings" | "calendar">;
const EMPTY: Loaded = { day: null, meetings: [], calendar: { connected: false, error: "" } };

async function loadDay(date: string): Promise<Loaded> {
  const day = await fetchDay(date);
  const fromServer = { day, meetings: day.meetings, calendar: { connected: day.calendarConnected, error: "" } };
  if (!day.calendarScript) return fromServer;
  try {
    return { day, meetings: await fetchMeetings(day.calendarScript, date), calendar: { connected: true, error: "" } };
  } catch (error) {
    return { ...fromServer, calendar: { connected: false, error: errorMessage(error) } };
  }
}

/** Datos del día: bugs, HUs, sprint y reuniones. */
export function useDay(date: string): DayState {
  const [loaded, setLoaded] = useState<Loaded>(EMPTY);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latest.current;
    const isCurrent = () => request === latest.current; // descarta respuestas de una fecha anterior
    setLoading(true);
    setError("");
    try {
      const result = await loadDay(date);
      if (isCurrent()) setLoaded(result);
    } catch (cause) {
      if (isCurrent()) setError(errorMessage(cause));
    } finally {
      if (isCurrent()) setLoading(false);
    }
  }, [date]);

  useEffect(() => { void reload(); }, [reload]);
  return { ...loaded, error, loading, reload };
}
