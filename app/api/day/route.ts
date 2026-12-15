import { getContainer } from "@/src/infrastructure/container";
import { input, parse, queryOf, respond } from "@/src/infrastructure/http/route";

/** ?date= (por defecto hoy) → reuniones, bugs/HUs y sprint. */
export const GET = (request: Request) => respond(() =>
  getContainer().getDay.execute(parse(input.date.optional(), queryOf(request).date)));
