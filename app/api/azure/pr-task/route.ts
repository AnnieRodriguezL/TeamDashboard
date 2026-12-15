import { z } from "zod";
import { getContainer } from "@/src/infrastructure/container";
import { input, readJson, respond } from "@/src/infrastructure/http/route";

const body = z.object({
  pullRequestId: input.id("Falta el PR"),
  title: input.text("Falta el título"),
  hours: input.hours,
  description: input.text("Falta la descripción"),
  date: input.date,
});

/** Igual que la tarea de bug, para un PR sin work items. */
export const POST = (request: Request) => respond(async () =>
  getContainer().createPullRequestTask.execute(await readJson(request, body)));
