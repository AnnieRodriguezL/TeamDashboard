import axios, { type AxiosInstance, type AxiosRequestConfig } from "axios";
import type { z } from "zod";
import { AppError, errorMessage } from "../../core/domain/errors";

const MAX_DETAIL = 500;
const UNAUTHORIZED = 401;
const WEB_PAGE = /^\s*<(!doctype|html)/i;

const asText = (data: unknown): string => (typeof data === "string" ? data : (JSON.stringify(data) ?? ""));

/** Mensaje propio para un error conocido; undefined = usar el genérico. */
export type ErrorTranslator = (status: number, body: string) => string | undefined;

/**
 * Cliente HTTP de un servicio externo. Valida cada respuesta con un esquema y traduce los errores a mensajes
 * para el usuario. El error de axios nunca se propaga: incluye las credenciales de la petición.
 */
export class ExternalService {
  constructor(
    private readonly name: string,
    private readonly http: AxiosInstance,
    private readonly translate: ErrorTranslator = () => undefined,
  ) {}

  async request<Output>(request: AxiosRequestConfig, schema: z.ZodType<Output>): Promise<Output> {
    const parsed = schema.safeParse(await this.send(request));
    if (parsed.success) return parsed.data;
    const where = parsed.error.issues[0]?.path.join(".") || "respuesta";
    throw new AppError("external", `${this.name} devolvió datos con un formato inesperado (${where})`);
  }

  private async send(request: AxiosRequestConfig): Promise<unknown> {
    try {
      const { data } = await this.http.request<unknown>(request);
      // Sin sesión válida, Azure y Google responden 200 con su página de inicio de sesión.
      if (typeof data === "string" && WEB_PAGE.test(data)) throw this.failure(UNAUTHORIZED, "respondió una página web");
      return data;
    } catch (error) {
      if (!axios.isAxiosError(error)) throw error;
      if (error.response) throw this.failure(error.response.status, asText(error.response.data));
      throw new AppError("external", `No se pudo conectar con ${this.name}: ${errorMessage(error)}`);
    }
  }

  private failure(status: number, body: string): AppError {
    return new AppError("external", this.translate(status, body) ?? `${this.name} ${status}: ${body.slice(0, MAX_DETAIL)}`);
  }
}

export const createHttpClient = (timeoutMs: number): AxiosInstance => axios.create({ timeout: timeoutMs });
