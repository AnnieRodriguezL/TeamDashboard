import { getContainer } from "@/src/infrastructure/container";
import { input, parse, queryOf, respond } from "@/src/infrastructure/http/route";

const documentId = input.text("Falta el documento");

/** ?doc= → Markdown del documento. Se lee en cada petición: los cambios se ven sin reiniciar. */
export const GET = (request: Request) => respond(async () => ({
  text: await getContainer().getDocument.execute(parse(documentId, queryOf(request).doc)),
}));
