import { getContainer } from "@/src/infrastructure/container";
import { input, parse, queryOf, respond } from "@/src/infrastructure/http/route";

const prId = input.id("Id de PR inválido");

/** ?id= → PR con sus work items y la descripción sugerida para la tarea. */
export const GET = (request: Request) => respond(() =>
  getContainer().getPullRequest.execute(parse(prId, queryOf(request).id)));
