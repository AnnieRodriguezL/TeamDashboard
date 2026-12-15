import { EmptyState } from "./ui/empty-state";

/** Por qué no hay reuniones cuando Calendar no está conectado. */
export const CalendarNotice = ({ error }: { error: string }) => (
  <EmptyState>
    {error
      ? `No se pudieron leer las reuniones: ${error}`
      : "Google Calendar no está conectado. Configura GOOGLE_CALENDAR_SCRIPT_URL en .env (ver scripts/calendar-apps-script.js)."}
  </EmptyState>
);
