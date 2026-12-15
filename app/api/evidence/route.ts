import { getContainer } from "@/src/infrastructure/container";
import { input, parse, queryOf, readImages, respond } from "@/src/infrastructure/http/route";

const imageName = input.text("Falta el nombre de la imagen");

/** ?date= → imágenes guardadas del día · ?date=&name= → una imagen. */
export const GET = (request: Request) => respond(async () => {
  const { date, name } = queryOf(request);
  const { dayEvidence } = getContainer();
  const day = parse(input.date, date);
  if (!name) return { files: await dayEvidence.list(day) };
  const image = await dayEvidence.read(day, name);
  return new Response(new Uint8Array(image.data), {
    headers: { "Content-Type": image.type, "Cache-Control": "no-store", "Content-Security-Policy": "sandbox" },
  });
});

/** FormData: date, files → guarda imágenes del día. */
export const POST = (request: Request) => respond(async () => {
  const form = await request.formData();
  const date = parse(input.date, form.get("date"));
  return { files: await getContainer().dayEvidence.add(date, await readImages(form)) };
});

/** ?date=&name= → quita una imagen del día. */
export const DELETE = (request: Request) => respond(async () => {
  const { date, name } = queryOf(request);
  return { files: await getContainer().dayEvidence.remove(parse(input.date, date), parse(imageName, name)) };
});
