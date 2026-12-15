import { promises as fs } from "node:fs";
import path from "node:path";
import type { AxiosInstance } from "axios";
import { z } from "zod";
import type { CalendarAuthorization } from "../../core/ports/calendar";
import type { Clock } from "../../core/ports/clock";
import type { AppConfig } from "../config/config";
import { ExternalService } from "../http/external-service";

const TOKEN_FILE = "google-token.json";
const OWNER_ONLY = 0o600;
const RENEW_BEFORE_MS = 60_000;

const storedToken = z.object({ access_token: z.string(), refresh_token: z.string().optional(), expires_at: z.number() });
const tokenResponse = z.object({ access_token: z.string(), refresh_token: z.string().optional(), expires_in: z.number() });
type StoredToken = z.infer<typeof storedToken>;

/** Conexión OAuth con Google Calendar (alternativa al Apps Script). El token se guarda en la carpeta de datos. */
export class GoogleAuthorization implements CalendarAuthorization {
  private readonly service: ExternalService;
  private readonly file: string;

  constructor(
    http: AxiosInstance,
    private readonly config: AppConfig["google"],
    dataDir: string,
    private readonly clock: Clock,
  ) {
    this.service = new ExternalService("Google OAuth", http);
    this.file = path.join(dataDir, TOKEN_FILE);
  }

  authorizationUrl(): string {
    const client = this.config.oauthClient();
    const params = new URLSearchParams({
      client_id: client.id,
      redirect_uri: client.redirectUri,
      response_type: "code",
      scope: this.config.calendarScope,
      access_type: "offline",
      prompt: "consent",
    });
    return `${this.config.authorizeUrl}?${params}`;
  }

  async exchangeCode(code: string): Promise<void> {
    await this.requestToken({ code, grant_type: "authorization_code", redirect_uri: this.config.oauthClient().redirectUri });
  }

  /** Token vigente, renovado si hace falta. null = el usuario aún no conectó su calendario. */
  async accessToken(): Promise<string | null> {
    const token = await this.load();
    if (!token) return null;
    if (this.clock.now().getTime() < token.expires_at - RENEW_BEFORE_MS) return token.access_token;
    if (!token.refresh_token) return null;
    return this.requestToken({ refresh_token: token.refresh_token, grant_type: "refresh_token" }, token.refresh_token);
  }

  private async requestToken(grant: Record<string, string>, currentRefreshToken?: string): Promise<string> {
    const client = this.config.oauthClient();
    const token = await this.service.request({
      method: "POST",
      url: this.config.tokenUrl,
      data: new URLSearchParams({ client_id: client.id, client_secret: client.secret, ...grant }),
    }, tokenResponse);
    await this.save({
      access_token: token.access_token,
      refresh_token: token.refresh_token ?? currentRefreshToken,
      expires_at: this.clock.now().getTime() + token.expires_in * 1000,
    });
    return token.access_token;
  }

  private async save(token: StoredToken): Promise<void> {
    await fs.mkdir(path.dirname(this.file), { recursive: true });
    await fs.writeFile(this.file, JSON.stringify(token), { mode: OWNER_ONLY });
  }

  private async load(): Promise<StoredToken | null> {
    try {
      return storedToken.parse(JSON.parse(await fs.readFile(this.file, "utf8")));
    } catch {
      return null; // sin archivo o dañado: hay que volver a conectar
    }
  }
}
