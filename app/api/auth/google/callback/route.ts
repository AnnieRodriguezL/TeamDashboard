import { NextResponse } from "next/server";
import { validationError } from "@/src/core/domain/errors";
import { getContainer } from "@/src/infrastructure/container";
import { queryOf, respond } from "@/src/infrastructure/http/route";

/** Google vuelve aquí con el código de autorización. */
export const GET = (request: Request) => respond(async () => {
  const { code, error } = queryOf(request);
  if (!code) throw validationError(error || "Sin código");
  await getContainer().calendarAuthorization.exchangeCode(code);
  return NextResponse.redirect(new URL("/", request.url));
});
