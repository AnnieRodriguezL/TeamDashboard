import { z } from "zod";
import { getContainer } from "@/src/infrastructure/container";
import { input, readJson, respond } from "@/src/infrastructure/http/route";

const body = z.object({ id: input.id("Falta el id"), state: input.text("Falta el estado") });

/** Cambia el estado de un bug o HU. */
export const POST = (request: Request) => respond(async () => {
  const { id, state } = await readJson(request, body);
  return getContainer().changeState.execute(id, state);
});
