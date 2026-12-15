import { z } from "zod";
import { getContainer } from "@/src/infrastructure/container";
import { input, parse, queryOf, readJson, respond } from "@/src/infrastructure/http/route";

/** Los mínimos (horas, longitud de la descripción…) los revisa el caso de uso. */
const report = z.object({
  date: input.date,
  projectId: input.id("Falta el proyecto"),
  taskId: input.id("Falta la tarea"),
  hours: input.hours,
  description: input.text("Falta la descripción"),
  evidenceUrl: z.string().trim(),
  transport: z.string().optional(),
});
const body = z.object({ report, confirmed: z.boolean() });

/** ?date= (por defecto hoy) → tarea diaria y estado del día en RIPOR. */
export const GET = (request: Request) => respond(() =>
  getContainer().getReportDay.execute(parse(input.date.optional(), queryOf(request).date)));

/** confirmed=false valida sin guardar; confirmed=true guarda, y solo se envía tras la confirmación del usuario. */
export const POST = (request: Request) => respond(async () => {
  const { report: data, confirmed } = await readJson(request, body);
  const { registerDay } = getContainer();
  return confirmed ? registerDay.execute(data) : registerDay.validate(data);
});
