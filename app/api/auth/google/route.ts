import { NextResponse } from "next/server";
import { getContainer } from "@/src/infrastructure/container";
import { respond } from "@/src/infrastructure/http/route";

/** Lleva a Google para autorizar la lectura del calendario. */
export const GET = () => respond(async () => NextResponse.redirect(getContainer().calendarAuthorization.authorizationUrl()));
