import { z } from "zod";
import { getContainer } from "@/src/infrastructure/container";
import { input, readJson, respond } from "@/src/infrastructure/http/route";

const body = z.object({ text: input.text("El mensaje está vacío") });

/** Envía un mensaje al space del equipo. */
export const POST = (request: Request) => respond(async () => {
  await getContainer().sendNotification.execute((await readJson(request, body)).text);
  return { sent: true };
});
