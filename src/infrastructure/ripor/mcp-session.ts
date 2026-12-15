import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createInterface } from "node:readline";
import { z } from "zod";
import { AppError } from "../../core/domain/errors";

const JSON_RPC = "2.0";
const PROTOCOL_VERSION = "2025-03-26";
const CLIENT = { name: "riport-app", version: "1.0" };
const MAX_DETAIL = 300;

const response = z.object({
  id: z.number(),
  error: z.object({ message: z.string() }).optional(),
  result: z.object({
    content: z.array(z.object({ text: z.string().optional() })).optional(),
    isError: z.boolean().optional(),
  }).optional(),
});
type Response = z.infer<typeof response>;
type Pending = { resolve: (response: Response) => void; reject: (error: Error) => void };

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** Sesión con un servidor MCP local: un proceso al que se le habla JSON-RPC por stdin/stdout. */
export class McpSession {
  private readonly pending = new Map<number, Pending>();
  private readonly process: ChildProcessWithoutNullStreams;
  private readonly timer: NodeJS.Timeout;
  private lastId = 0;
  private stderr = "";
  private failure?: Error;

  private constructor(script: string, timeoutMs: number) {
    this.process = spawn(process.execPath, [script], { stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
    createInterface({ input: this.process.stdout }).on("line", (line) => this.receive(line));
    this.process.stderr.on("data", (chunk: Buffer) => { this.stderr += chunk.toString(); });
    this.process.on("error", (error) => this.fail(`No se pudo iniciar el conector de RIPOR (${script}): ${error.message}`));
    this.process.on("exit", (code) =>
      this.fail(`El conector de RIPOR se cerró (código ${code}). ${this.stderr.trim().slice(0, MAX_DETAIL)}`));
    // Escribir en un proceso ya cerrado emite este error; el cierre ya lo informa "exit".
    this.process.stdin.on("error", () => undefined);
    this.timer = setTimeout(() => {
      this.fail(`El conector de RIPOR no respondió en ${timeoutMs / 1000} s`);
      this.process.kill();
    }, timeoutMs);
  }

  /** Abre la sesión, ejecuta `work` y la cierra siempre. */
  static async run<T>(script: string, timeoutMs: number, work: (session: McpSession) => Promise<T>): Promise<T> {
    const session = new McpSession(script, timeoutMs);
    try {
      await session.send("initialize", { protocolVersion: PROTOCOL_VERSION, capabilities: {}, clientInfo: CLIENT });
      session.write({ method: "notifications/initialized" });
      return await work(session);
    } finally {
      session.close();
    }
  }

  async callTool<Output>(name: string, args: Record<string, unknown>, schema: z.ZodType<Output>): Promise<Output> {
    const { error, result } = await this.send("tools/call", { name, arguments: args });
    if (error) throw new AppError("external", `RIPOR (${name}): ${error.message}`);
    const text = (result?.content ?? []).map((part) => part.text ?? "").join("");
    if (result?.isError) throw new AppError("external", `RIPOR (${name}): ${text || "error"}`);
    const parsed = schema.safeParse(parseJson(text));
    if (!parsed.success) throw new AppError("external", `RIPOR (${name}) respondió algo inesperado: ${text.slice(0, MAX_DETAIL)}`);
    return parsed.data;
  }

  private send(method: string, params: unknown): Promise<Response> {
    if (this.failure) return Promise.reject(this.failure);
    const id = ++this.lastId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.write({ id, method, params });
    });
  }

  private write(message: Record<string, unknown>): void {
    this.process.stdin.write(`${JSON.stringify({ jsonrpc: JSON_RPC, ...message })}\n`);
  }

  private receive(line: string): void {
    const { data } = response.safeParse(parseJson(line)); // ignora lo que no sea una respuesta
    if (!data) return;
    this.pending.get(data.id)?.resolve(data);
    this.pending.delete(data.id);
  }

  private fail(message: string): void {
    this.failure ??= new AppError("external", message);
    for (const { reject } of this.pending.values()) reject(this.failure);
    this.pending.clear();
  }

  private close(): void {
    clearTimeout(this.timer);
    this.process.kill();
  }
}
