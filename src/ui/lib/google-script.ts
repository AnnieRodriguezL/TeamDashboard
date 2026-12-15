import { z } from "zod";
import { errorMessage } from "../../core/domain/errors";
import { meetingFromScriptEvent, type Meeting, type ScriptAccess } from "../../core/domain/meeting";

const TIMEOUT_MS = 20_000;

const scriptError = z.object({ error: z.string().min(1) });
const meetingsResponse = z.object({
  events: z.array(z.object({ id: z.string(), title: z.string(), start: z.string(), end: z.string() })).default([]),
});
const peopleResponse = z.object({
  people: z.array(z.object({ id: z.string().default(""), name: z.string().default(""), email: z.string().default("") })),
  tried: z.array(z.string()).default([]),
});

export type DirectoryPerson = z.infer<typeof peopleResponse>["people"][number];

/**
 * Llama al Apps Script con JSONP (una etiqueta <script>), no con axios: el script exige la sesión de Google
 * del usuario y no permite peticiones de otro origen. Solo una etiqueta envía esa sesión.
 */
function callScript({ url, token }: ScriptAccess, params: Record<string, string>): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const callback = `__gs_${crypto.randomUUID().replaceAll("-", "")}`;
    const address = new URL(url);
    Object.entries({ ...params, token, callback }).forEach(([name, value]) => address.searchParams.set(name, value));
    const element = document.createElement("script");

    const finish = (settle: () => void) => {
      clearTimeout(timer);
      Reflect.deleteProperty(window, callback);
      element.remove();
      settle();
    };
    const fail = (message: string) => finish(() => reject(new Error(message)));
    const timer = setTimeout(
      () => fail("El script de Google no respondió. Abre Google en este navegador con tu cuenta de Linktic y recarga."),
      TIMEOUT_MS,
    );
    Reflect.set(window, callback, (data: unknown) => {
      const { data: failure } = scriptError.safeParse(data);
      if (failure) fail(failure.error);
      else finish(() => resolve(data));
    });
    element.onerror = () => fail(
      "No se pudo cargar el script de Google. Revisa que tengas sesión de Linktic en este navegador " +
      "y que el script esté actualizado y reimplementado.",
    );
    element.src = address.toString();
    document.head.appendChild(element);
  });
}

export async function fetchMeetings(access: ScriptAccess, date: string): Promise<Meeting[]> {
  try {
    return meetingsResponse.parse(await callScript(access, { date })).events.map(meetingFromScriptEvent);
  } catch (error) {
    throw new Error(`Script de Calendar: ${errorMessage(error)}`);
  }
}

/** Personas del directorio de la empresa. `detail` explica dónde se buscó. */
export async function searchPeople(access: ScriptAccess, query: string): Promise<{ people: DirectoryPerson[]; detail: string }> {
  const { data } = peopleResponse.safeParse(await callScript(access, { action: "people", q: query }));
  if (!data)
    throw new Error(
      "el script de Apps Script no tiene la búsqueda de personas. Pega la versión nueva y reimplementa " +
      "(Gestionar implementaciones → editar → Nueva versión).",
    );
  return { people: data.people, detail: data.tried.join(" · ") };
}
