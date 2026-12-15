import { NextResponse } from "next/server";
import { z } from "zod";
import { isIsoDate } from "../../core/domain/calendar-date";
import { AppError, errorMessage, validationError, type ErrorKind } from "../../core/domain/errors";
import type { ImageFile } from "../../core/domain/evidence";

const STATUS: Record<ErrorKind, number> = { validation: 400, "not-found": 404, config: 500, external: 502 };
const UNEXPECTED = 500;

/** Ejecuta una ruta y convierte el resultado o el error en la respuesta HTTP. */
export async function respond(work: () => Promise<unknown>): Promise<Response> {
  try {
    const result = await work();
    return result instanceof Response ? result : NextResponse.json(result);
  } catch (error) {
    const status = error instanceof AppError ? STATUS[error.kind] : UNEXPECTED;
    return NextResponse.json({ error: errorMessage(error) }, { status });
  }
}

/** Valida datos de entrada. Cada campo del esquema lleva el mensaje que verá el usuario. */
export function parse<Output>(schema: z.ZodType<Output>, data: unknown): Output {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  throw validationError([...new Set(result.error.issues.map((issue) => issue.message))].join(". "));
}

export const readJson = async <Output>(request: Request, schema: z.ZodType<Output>): Promise<Output> =>
  parse(schema, await request.json().catch(() => undefined));

export const queryOf = (request: Request): Record<string, string> =>
  Object.fromEntries(new URL(request.url).searchParams);

export const input = {
  id: (message: string) => z.coerce.number(message).int(message).positive(message),
  text: (message: string) => z.string(message).trim().min(1, message),
  hours: z.coerce.number("Faltan las horas").positive("Faltan las horas"),
  date: z.string("Falta la fecha").refine(isIsoDate, "Fecha inválida"),
};

export async function readImages(form: FormData): Promise<ImageFile[]> {
  const files = form.getAll("files").filter((entry) => entry instanceof File);
  if (!files.length) throw validationError("Faltan las imágenes");
  return Promise.all(files.map(async (file) => ({
    name: file.name || "evidencia.png",
    type: file.type,
    data: new Uint8Array(await file.arrayBuffer()),
  })));
}
