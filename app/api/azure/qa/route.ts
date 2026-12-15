import { z } from "zod";
import { getContainer } from "@/src/infrastructure/container";
import { input, readJson, respond } from "@/src/infrastructure/http/route";

const EMPTY = "No hay bugs ni HUs para actualizar";
const body = z.object({
  ids: z.array(input.id(EMPTY), EMPTY).min(1, EMPTY),
  /** A quién se asignan las HUs. Los bugs van a su "QA Asignado". */
  storyAssignee: z.object({ name: z.string(), email: input.text("Falta la persona") }).optional(),
});

/** Pasa a QA los bugs o HUs notificados. */
export const POST = (request: Request) => respond(async () => {
  const { ids, storyAssignee } = await readJson(request, body);
  return { results: await getContainer().handoffToQa.execute(ids, storyAssignee) };
});
