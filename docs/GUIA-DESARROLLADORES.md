# Guía para desarrolladores

Cómo está construida la app, por qué, y cómo trabajar en ella. Las convenciones de código, commits y PR están en [CODING_STANDARDS.md](../CODING_STANDARDS.md). Para saber *qué hace* cada pestaña, mira
[PROYECTO.md](PROYECTO.md).

---

## 1. La idea en 30 segundos

Es una app **local**: cada persona la corre en su equipo con sus propias credenciales. Automatiza el trabajo
administrativo del día con cuatro sistemas que no son nuestros: Azure DevOps, RIPOR, Google Calendar y Google Chat.

Usa **arquitectura hexagonal** (puertos y adaptadores). Las reglas del negocio están en el centro y no saben que
existen Azure, Next.js ni React. Todo lo demás se conecta a ese centro.
La sección 6 sigue un ejemplo por todas las capas.

```
   ENTRADA                        NÚCLEO (src/core)                      SALIDA
                        ┌───────────────────────────────┐
 Navegador              │  application  (casos de uso)  │          src/infrastructure
 src/ui ──► app/api ───►│      │                        │
                        │      ├──► domain  (reglas)    │     ┌──► azure/    ──► dev.azure.com
                        │      │                        │     ├──► ripor/    ──► conector de RIPOR
                        │      └──► ports (interfaces) ◄┼─────┼──► google/   ──► Calendar, Chat
                        └───────────────────────────────┘     └──► storage/  ──► .data/
```

**Regla de oro:** las dependencias apuntan hacia el núcleo. `src/core` nunca importa de `infrastructure`, `ui` ni `app`.

---

## 2. Dónde está cada cosa

```
config/app.config.json     Valores del proceso y de los servicios (estados, etiquetas, jornada, límites, URLs)
app/
  page.tsx                 Entrega a la interfaz la configuración pública
  api/**/route.ts          Rutas HTTP: validan la entrada y llaman a un caso de uso
src/
  core/
    domain/                Reglas puras, sin red ni disco
    ports/                 Interfaces de lo que el núcleo necesita de afuera
    application/           Casos de uso: los pasos de cada proceso
  infrastructure/
    container.ts           Conecta cada puerto con su adaptador
    config/                Lee y valida app.config.json y .env
    http/                  Cliente axios para servicios externos y utilidades de las rutas
    azure/  ripor/  google/  storage/     Adaptadores
  ui/
    app-shell.tsx          Menú, fecha y pestaña activa
    api/                   Llamadas a /api con axios
    layout/                Menú lateral y barra superior
    components/ui/         Piezas visuales base: Button, Card, Field, Table, Badge…
    components/  hooks/  lib/             Otras piezas compartidas
    features/              Una carpeta por pestaña
tests/                     Pruebas, con Azure y RIPOR simulados en memoria
```

### ¿Dónde pongo mi código?

| Si es… | Va en… | Ejemplo |
|---|---|---|
| Una regla o un cálculo | `core/domain` | `qa-handoff.ts`: qué cambia al pasar a QA |
| Una secuencia de pasos | `core/application` | `register-day.ts`: RIPOR, tarea diaria e imágenes |
| Algo que se le pide a otro sistema | `core/ports` (la interfaz) y `infrastructure` (cómo se hace) | `time-reporting.ts` y `ripor-time-reporting.ts` |
| Un valor del proceso | `config/app.config.json` | `"qaTag": "En QA"` |
| Un secreto o dato personal | `.env` | `AZDO_PAT` |
| Un color, radio o fuente | `@theme` en `app/globals.css` | `--color-brand` |
| Una pieza visual reutilizable | `ui/components/ui` | `button.tsx` |
| Una pantalla | `ui/features/<nombre>` | `notify/` |

---

## 3. SOLID en este proyecto

| Principio | Dónde se ve |
|---|---|
| **S**: una responsabilidad | `planQaHandoff` *decide* los cambios, `HandoffToQa` los *aplica* y `AzureWorkItems` los *traduce* a la API |
| **O**: abierto a extensión | El paso a QA es una lista de reglas independientes (`RULES`): agregar una no obliga a tocar las demás |
| **L**: sustitución | `FakeAzure`, en las pruebas, reemplaza a Azure sin que los casos de uso lo noten |
| **I**: interfaces pequeñas | `WorkItemReader`, `WorkItemWriter` y `TaskFinder` están separadas: `ChangeState` solo conoce la de escritura |
| **D**: inversión de dependencias | Los casos de uso reciben interfaces por el constructor. Solo `container.ts` conoce las clases concretas |

---

## 4. Reglas de código

`npm test` falla si se rompe alguna de las tres primeras o la dirección de las dependencias
(ver [tests/architecture.test.ts](../tests/architecture.test.ts)).

1. **Nada de `any`.** Lo que llega de afuera es `unknown` hasta que un esquema de **zod** lo valida.
2. **Nada de `fetch`: las peticiones van con axios.** En el servidor, con `ExternalService`; en la interfaz, con `ui/api/http.ts`.
3. **`process.env` solo se lee en `container.ts`.** El resto recibe la configuración ya validada.
4. **Nada de valores del proceso en el código.** Estados, etiquetas, horas, límites y URLs van en `config/app.config.json`.
   Sí son constantes con nombre los detalles técnicos de un protocolo, como `System.Title` o la versión de MCP.
5. **Los errores esperados son `AppError`.** Su tipo define el código HTTP y su mensaje está escrito para el usuario.
6. **Confirmar antes de escribir** en Azure o RIPOR (`confirmAction`).
7. **Los estilos van con Tailwind, en el componente** (ver la sección siguiente). `npm test` también lo comprueba.
8. Código en inglés; comentarios y mensajes en español. Un comentario explica el *porqué*, no lo que ya dice el código.

**Dos conexiones no usan axios porque no son peticiones HTTP normales:**
- **RIPOR:** su conector es un programa local, y se le habla por stdin/stdout (`mcp-session.ts`).
- **Apps Script de Google, desde el navegador:** exige tu sesión de Google y no admite peticiones de otro origen. Se carga
  con una etiqueta `<script>` (JSONP, en `ui/lib/google-script.ts`).

### Estilos

- **Los valores están en un solo lugar:** el bloque `@theme` de `app/globals.css`. `--color-brand` crea `bg-brand`, `text-brand`
  y `border-brand`. Para cambiar el azul de toda la app se edita esa línea.
- **Las pantallas arman piezas, no estilos:** `<Button variant="secondary">`, `<Card>`, `<Field label="Horas">`. Si una pieza
  necesita otra apariencia, agrégale una variante; las piezas base no reciben `className`.
- **Escribe los nombres de clase completos.** Tailwind no detecta `bg-${color}`: usa un objeto con las opciones, como
  `VARIANTS` en `button.tsx`. Para unir clases condicionales está `cx`.
- **Sin `style` ni clases propias en `globals.css`.** Ahí solo van el tema y los elementos HTML base.

---

## 5. Tecnologías y por qué

| Pieza | Por qué |
|---|---|
| **Next.js 15** | Interfaz y backend en un solo proceso. El backend protege el token de Azure y puede ejecutar el conector de RIPOR; el navegador no puede hacer ninguna de las dos cosas |
| **React 19** | Estado local y hooks; el tamaño de la app no justifica una librería de estado |
| **TypeScript estricto** | Los errores se ven al compilar, antes de tocar datos reales |
| **axios** | Un solo lugar para el tiempo límite, la autenticación y la traducción de errores |
| **zod** | Valida en ejecución lo que TypeScript no puede comprobar: respuestas externas, `.env` y entradas |
| **Tailwind CSS 4** | El estilo queda junto al componente y todos los colores salen del mismo tema |
| **sweetalert2** | Confirmaciones y avisos |
| **vitest** | Pruebas rápidas con TypeScript, sin configuración |

No hay base de datos: Azure y RIPOR son la fuente de verdad. En `.data/` solo quedan las imágenes del día y, si se usa
OAuth, la sesión de Google.

---

## 6. Cómo se conectan las capas

Ejemplo real: en Actividades, cambias un bug de "1. En Planeacion" a "2. En Curso". El código está resumido.

```
 1. Pantalla        ui/features/activities        el usuario elige el estado y confirma
        │  changeState(id, "2. En Curso")
 2. Cliente HTTP    ui/api/work-items.ts          POST /api/azure/state con axios
        │  { id, state }
 3. Ruta            app/api/azure/state           valida los datos y pide el caso de uso
        │  execute(id, state)
 4. Caso de uso     core/application              aplica la regla y pide guardar
        │  writer.update(id, { state })
 5. Puerto          core/ports                    interfaz: "algo que sabe guardar un work item"
        │
 6. Adaptador       infrastructure/azure          lo traduce a la API de Azure
        │  PATCH
    Azure DevOps
```

La respuesta vuelve por el mismo camino: Azure devuelve el work item guardado y la pantalla muestra su estado.

### Pantalla y cliente HTTP

La pantalla no sabe de URLs ni de Azure: llama a una función.

```ts
// src/ui/api/work-items.ts
export const changeState = async (id: number, state: string): Promise<string> =>
  (await http.post<{ state: string }>("/azure/state", { id, state })).data.state;
```

### Ruta

Valida lo que llega y entrega el trabajo. No tiene reglas del negocio.

```ts
// app/api/azure/state/route.ts
const body = z.object({ id: input.id("Falta el id"), state: input.text("Falta el estado") });

export const POST = (request: Request) => respond(async () => {
  const { id, state } = await readJson(request, body);
  return getContainer().changeState.execute(id, state);
});
```

### Caso de uso, con una regla del dominio

Recibe el puerto por el constructor. `selectableStates` es la regla: qué estados se pueden elegir.

```ts
// src/core/application/change-state.ts
export class ChangeState {
  constructor(private readonly writer: WorkItemWriter, private readonly states: ProcessStates) {}

  async execute(id: number, state: string) {
    const target = selectableStates(this.states).find((candidate) => sameLabel(candidate, state));
    if (!target) throw validationError(`Estado no permitido: "${state}"`);
    const updated = await this.writer.update(id, { state: target });
    return { id, state: updated.state };
  }
}
```

### Puerto

El núcleo dice **qué** necesita. No dice cómo se hace ni quién lo hace.

```ts
// src/core/ports/work-items.ts
export interface WorkItemWriter {
  update(id: number, changes: WorkItemChanges): Promise<WorkItem>;
}
```

### Adaptador

Cumple el puerto. Es el único que sabe que el estado se llama `System.State` y que Azure usa PATCH.

```ts
// src/infrastructure/azure/azure-work-items.ts
export class AzureWorkItems implements WorkItemReader, WorkItemWriter, TaskFinder {
  async update(id: number, changes: WorkItemChanges): Promise<WorkItem> {
    const raw = await this.client.request({
      method: "PATCH", url: this.itemUrl(id), headers: JSON_PATCH, data: toPatch(changes, customFields),
    }, rawWorkItem);
    return toWorkItem(raw, this.client.workItemUrl, customFields);
  }
}
```

### Contenedor: donde se unen las piezas

`ChangeState` pide un `WorkItemWriter` y aquí se le entrega el de Azure. Es el único archivo que conoce los dos lados.

```ts
// src/infrastructure/container.ts
const workItems = new AzureWorkItems(azure, queries, policy);

return {
  changeState: new ChangeState(workItems, policy.states),
};
```

### Qué se gana

- **Probar sin red:** en las pruebas se entrega `FakeAzure` en lugar de `AzureWorkItems`, y el caso de uso no cambia.
- **Cambiar de proveedor:** para usar Jira se escribe otro adaptador y se cambia el contenedor. El núcleo y la pantalla siguen igual.
- **Saber dónde buscar:** si falla la regla, es el núcleo; si Azure cambió un campo, es el adaptador; si se ve mal, es `ui`.

### Otro recorrido, con varios pasos: registrar horas

1. `ui/features/report/report-form.tsx` arma el `TimeReport` y pide confirmación (`register-report.ts`).
2. `ui/api/report.ts` hace `POST /api/riport` con axios.
3. `app/api/riport/route.ts` valida el cuerpo con zod y llama a `registerDay`.
4. `core/application/register-day.ts` ejecuta los pasos:
   1. si no hay enlace de evidencia, valida con RIPOR y crea la tarea diaria para usar el suyo;
   2. registra en RIPOR (puerto `TimeReporting`); si lo rechaza, se detiene sin tocar Azure;
   3. deja la descripción en la tarea diaria y la cierra (`DailyTasks.publish`); si no existe, la crea;
   4. publica las imágenes y solo entonces las borra del disco.
5. Si falla el paso 3 o el 4, el resultado lleva un aviso en `warnings`: las horas ya quedaron registradas y RIPOR no
   permite deshacerlas.

---

## 7. Cómo agregar una funcionalidad

Siempre **de adentro hacia afuera**. Ejemplo: cambiar la prioridad de un bug.

1. **Dominio:** agrega `priority?: number` a `WorkItemChanges` y, si hay una regla (valores permitidos), su función.
2. **Puerto:** si ningún puerto ofrece lo que necesitas, agrégalo. Aquí alcanza con `WorkItemWriter.update`.
3. **Caso de uso:** `core/application/change-priority.ts`, con las interfaces en el constructor.
4. **Prueba:** con `FakeAzure`, sin red.
5. **Adaptador:** traduce `priority` al campo de Azure en `toPatch` (`work-item-mapper.ts`).
6. **Contenedor:** crea el caso de uso en `container.ts`.
7. **Ruta:** `app/api/azure/priority/route.ts`, con su esquema de entrada.
8. **Interfaz:** la función en `ui/api/work-items.ts` y el control en `ui/features/activities`. Si es una pestaña nueva,
   agrégala a `FEATURES` en `app-shell.tsx`: sale en el menú y en Inicio.
9. `npm run check`, y actualiza esta documentación si cambió algo que se explica aquí.

**Cambiar un proveedor** (otro chat, otro sistema de horas): escribe un adaptador que implemente el mismo puerto y
cámbialo en `container.ts`. El núcleo y la interfaz no se tocan.

---

## 8. Trabajar en el día a día

```bash
bash iniciar.sh      # primera vez: dependencias, .env y conector de RIPOR
npm run dev          # arrancar
npm test             # pruebas, sin red
npm run check        # tipos + pruebas: ejecútalo antes de cada commit
npm run build        # compilación de producción
```

> Las pruebas no tocan sistemas reales, pero **la app sí**: en desarrollo escribe en tu Azure y tu RIPOR de verdad. Prueba
> con un work item tuyo, y recuerda que lo registrado en RIPOR solo se corrige en su web.

### Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| "Azure DevOps no aceptó el token" | `AZDO_PAT` vencido o sin permisos. Crea otro y reinicia la app |
| "El equipo AZDO_TEAM ya no existe" | Lo renombraron. Pon su nombre nuevo o, mejor, su id, que no cambia |
| "devolvió datos con un formato inesperado" | Cambió la respuesta del servicio. El mensaje dice el campo: revisa su esquema de zod |
| Azure responde 400 con `TF…` | Un campo o estado no es válido en el proceso. Revisa `config/app.config.json` |
| "El conector de RIPOR se cerró" | Sesión vencida: `node ~/ripor-mcp.mjs login` |
| Reuniones vacías | La URL del Apps Script debe terminar en `/exec` y el token debe coincidir con el del script |

### Detalles que conviene saber

- **Etiquetas de Azure:** se escriben con `replace`, porque con `add` Azure a veces las combina con las que ya había. Después
  se verifican y, si hace falta, se reintenta una vez.
- **Tarea diaria:** su título no lleva el año. Por eso se busca entre las creadas a menos de seis meses de la fecha.
- **Tareas agrupadas a mano** (`Actividades_10_11_Diciembre_…`): la app las reconoce y nunca las modifica.
- **Buscar personas en toda la organización** responde 401 con un PAT. Por eso se usa el equipo más el directorio de Google.

### Seguridad

- Nunca subas `.env`, `.data/` ni `mi-calendar-apps-script.js`: están en `.gitignore`.
- El navegador solo recibe lo que define `UiConfig` (`ui/config.tsx`) y el acceso al Apps Script del usuario. No agregues secretos.
- Los errores de axios incluyen las credenciales de la petición: `ExternalService` los traduce y nunca los propaga.

---

## 9. Límites conocidos

- **Un solo usuario por instalación.** El token, la sesión de RIPOR y las imágenes son de quien la ejecuta. Para
  publicarla en un servidor habría que separar credenciales y datos por persona.
- **La interfaz no tiene pruebas automáticas.** Las reglas que usa sí, porque están en el dominio.
