import { EVIDENCE_HEADING } from "@/src/core/domain/evidence";
import { getContainer } from "@/src/infrastructure/container";
import { input, parse, readImages, respond } from "@/src/infrastructure/http/route";

const workItemId = input.id("Falta el work item");

/** Publica imágenes en la Discusión de un work item. FormData: workItemId, files. */
export const POST = (request: Request) => respond(async () => {
  const form = await request.formData();
  const id = parse(workItemId, form.get("workItemId"));
  const [result] = await getContainer().publishEvidence.execute([{ id, heading: EVIDENCE_HEADING }], await readImages(form));
  return result;
});
