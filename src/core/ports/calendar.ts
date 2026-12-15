import type { IsoDate } from "../domain/calendar-date";
import type { Meeting, ScriptAccess } from "../domain/meeting";

export interface Calendar {
  /** null = el calendario no está conectado en el servidor. */
  listMeetings(date: IsoDate): Promise<Meeting[] | null>;
  /** Acceso para que el navegador consulte el calendario, si está configurado así. */
  browserAccess(): ScriptAccess | null;
}

export interface CalendarAuthorization {
  authorizationUrl(): string;
  exchangeCode(code: string): Promise<void>;
}
