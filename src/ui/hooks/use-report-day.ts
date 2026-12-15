import { useCallback, useEffect, useRef, useState } from "react";
import type { ReportDay } from "../../core/application/get-report-day";
import { errorMessage } from "../../core/domain/errors";
import { fetchReportDay } from "../api/report";

/** Estado del día para reportar. Se consulta al abrir la pestaña y al cambiar la fecha. */
export function useReportDay(date: string, active: boolean) {
  const [reportDay, setReportDay] = useState<ReportDay | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latest.current;
    setLoading(true);
    setError("");
    setReportDay(null);
    try {
      const result = await fetchReportDay(date);
      if (request === latest.current) setReportDay(result);
    } catch (cause) {
      if (request === latest.current) setError(errorMessage(cause));
    } finally {
      if (request === latest.current) setLoading(false);
    }
  }, [date]);

  useEffect(() => { if (active) void reload(); }, [active, reload]);
  return { reportDay, error, loading, reload };
}
