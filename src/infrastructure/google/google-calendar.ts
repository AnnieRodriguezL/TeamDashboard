import type { AxiosInstance } from "axios";
import { z } from "zod";
import { dayBounds, hoursBetween, type IsoDate } from "../../core/domain/calendar-date";
import { AppError } from "../../core/domain/errors";
import { meetingFromScriptEvent, meetingTitle, type Meeting, type ScriptAccess } from "../../core/domain/meeting";
import type { Calendar } from "../../core/ports/calendar";
import type { AppConfig } from "../config/config";
import { ExternalService } from "../http/external-service";
import type { GoogleAuthorization } from "./google-authorization";

/** Los scripts restringidos a un dominio tienen esta ruta: exigen la sesión de Google del navegador. */
const DOMAIN_SCRIPT_PATH = "/a/macros/";
const MAX_EVENTS = 100;
const UNAUTHORIZED = 401;

const scriptResponse = z.object({
  events: z.array(z.object({ id: z.string(), title: z.string(), start: z.string(), end: z.string() })).default([]),
  error: z.string().optional(),
});

const instant = z.object({ dateTime: z.string().optional() }).optional();
const calendarEvents = z.object({
  items: z.array(z.object({
    id: z.string(),
    status: z.string().optional(),
    summary: z.string().optional(),
    eventType: z.string().optional(),
    htmlLink: z.string().optional(),
    start: instant,
    end: instant,
    attendees: z.array(z.object({ self: z.boolean().optional(), responseStatus: z.string().optional() })).default([]),
  })),
});
type GoogleEvent = z.infer<typeof calendarEvents>["items"][number];

/** Reuniones de Google Calendar, por Apps Script si está configurado o por OAuth. */
export class GoogleCalendar implements Calendar {
  private readonly script: ExternalService;
  private readonly api: ExternalService;

  constructor(
    http: AxiosInstance,
    private readonly config: AppConfig["google"],
    private readonly authorization: GoogleAuthorization,
    private readonly timeZone: string,
  ) {
    this.script = new ExternalService("el script de Calendar", http, (status) =>
      status === UNAUTHORIZED
        ? "El script de Calendar no devolvió datos. Revisa que esté publicado como aplicación web con acceso para cualquier usuario."
        : undefined);
    this.api = new ExternalService("Google Calendar", http);
  }

  browserAccess(): ScriptAccess | null {
    const { url, token } = this.config.script;
    return url?.includes(DOMAIN_SCRIPT_PATH) ? { url, token } : null;
  }

  async listMeetings(date: IsoDate): Promise<Meeting[] | null> {
    if (this.browserAccess()) return null;
    const { script, oauthEnabled } = this.config;
    if (script.url) return this.fromScript(script.url, script.token, date);
    return oauthEnabled ? this.fromApi(date) : null;
  }

  private async fromScript(url: string, token: string, date: IsoDate): Promise<Meeting[]> {
    const { events, error } = await this.script.request({ url, params: { date, token } }, scriptResponse);
    if (error) throw new AppError("external", `Script de Calendar: ${error}`);
    return events.map(meetingFromScriptEvent);
  }

  private async fromApi(date: IsoDate): Promise<Meeting[] | null> {
    const token = await this.authorization.accessToken();
    if (!token) return null;
    const { start, end } = dayBounds(date, this.timeZone);
    const { items } = await this.api.request({
      url: `${this.config.calendarApiUrl}/calendars/${encodeURIComponent(this.config.calendarId)}/events`,
      headers: { Authorization: `Bearer ${token}` },
      params: {
        timeMin: start, timeMax: end, timeZone: this.timeZone,
        singleEvents: true, orderBy: "startTime", maxResults: MAX_EVENTS,
      },
    }, calendarEvents);
    return items.flatMap((event) => this.toMeeting(event));
  }

  /** Ignora cancelados, rechazados, de todo el día y los tipos que no son reuniones. */
  private toMeeting(event: GoogleEvent): Meeting[] {
    const start = event.start?.dateTime;
    const end = event.end?.dateTime;
    const declined = event.attendees.some((attendee) => attendee.self && attendee.responseStatus === "declined");
    const ignored = !!event.eventType && this.config.ignoredEventTypes.includes(event.eventType);
    if (!start || !end || declined || ignored || event.status === "cancelled") return [];
    return [{ id: event.id, title: meetingTitle(event.summary), start, end, hours: hoursBetween(start, end), link: event.htmlLink }];
  }
}
