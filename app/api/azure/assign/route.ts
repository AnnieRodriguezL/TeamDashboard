import { z } from "zod";
import { getContainer } from "@/src/infrastructure/container";
import { input, readJson, respond } from "@/src/infrastructure/http/route";

const body = z.object({ id: input.id("Falta el id"), assignee: input.text("Falta la persona") });

/** Reasigna un bug o HU. */
export const POST = (request: Request) => respond(async () => {
  const { id, assignee } = await readJson(request, body);
  return getContainer().assignWorkItem.execute(id, assignee);
});
