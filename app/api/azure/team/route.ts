import { getContainer } from "@/src/infrastructure/container";
import { respond } from "@/src/infrastructure/http/route";

/** Personas del equipo de Azure y quien usa la app. */
export const GET = () => respond(() => getContainer().getTeam.execute());
