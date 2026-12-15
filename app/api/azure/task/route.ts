import { z } from "zod";
import { getContainer } from "@/src/infrastructure/container";
import { input, readJson, respond } from "@/src/infrastructure/http/route";

const body = z.object({
  parentId: input.id("Falta el bug padre"),
  title: input.text("Falta el título"),
  hours: input.hours,
  description: input.text("Falta la descripción"),
  date: input.date,
});

/** Crea, cierra y anota en la tarea diaria la tarea que soluciona un bug. */
export const POST = (request: Request) => respond(async () =>
  getContainer().createBugTask.execute(await readJson(request, body)));
