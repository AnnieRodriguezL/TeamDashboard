# myTask: explicación del proyecto

## ¿Qué es y para qué sirve?

Es una aplicación web **local** (corre en tu equipo, en `http://localhost:3000`) que junta en una sola pantalla
lo que un desarrollador de Linktic hace todos los días repartido entre tres herramientas:

| Herramienta | Para qué se usa en la app |
|---|---|
| **Azure DevOps** | Ver tus bugs y HUs, cambiarles estado y asignado, crear tareas, llevar la *tarea diaria* |
| **Google Calendar / Google Chat** | Traer tus reuniones del día y notificar en el space del equipo |
| **RIPOR** | Registrar las horas del día |

**El problema que resuelve:** cada día hay que crear tareas en Azure con campos obligatorios, mantener una tarea
diaria `Actividades_DD_Mes_<Nombre>`, avisar al equipo cuando un bug pasa a QA y reportar horas en RIPOR con una
descripción de lo hecho. Todo eso es repetitivo y fácil de olvidar. La app lo arma por ti con lo que ya existe
(PRs, bugs, reuniones) y **siempre te pide confirmación** antes de cambiar algo.

---

## Tecnología

- **Next.js 15 + React 19 + TypeScript.** Una sola app con la página y las rutas `/api/*`.
- **axios** para todas las peticiones HTTP y **zod** para validar los datos que entran.
- **Tailwind CSS** para los estilos.
- **sweetalert2** para los avisos y las confirmaciones.
- **Ninguna base de datos.** Lo poco que se guarda va a la carpeta `.data/`.

**¿Por qué esta forma?**
- **Todo local:** el token personal de Azure (PAT) y la sesión de RIPOR nunca salen de tu equipo.
- **Backend propio en `/api`:** el navegador no puede llamar directo a Azure (CORS) y no debe ver el PAT.

---

## Estructura

Usa **arquitectura hexagonal**: las reglas del negocio están en el centro y los sistemas externos se conectan a ellas.

```
riport-app-linktic/
├── config/app.config.json      ← Valores del proceso: estados, etiquetas, jornada, límites
├── app/                        ← Página y rutas /api (Next.js)
├── src/
│   ├── core/                   ← Núcleo: no conoce Azure, RIPOR, Google ni React
│   │   ├── domain/             ← Reglas
│   │   ├── application/        ← Casos de uso (los pasos de cada proceso)
│   │   └── ports/              ← Lo que el núcleo necesita de afuera
│   ├── infrastructure/         ← Conexión real con Azure, RIPOR, Google y el disco
│   └── ui/                     ← Interfaz: una carpeta por pestaña en features/
├── tests/                      ← Pruebas automáticas
├── scripts/                    ← Apps Script de Google Calendar
├── docs/                       ← Esta documentación
├── iniciar.sh                  ← Instalación y arranque guiado
├── .env / .env.example         ← Configuración personal / plantilla
└── .data/                      ← (no se versiona) imágenes del día y sesión de Google
```

El detalle de cada capa, las reglas de código y cómo agregar funcionalidades están en la
[guía para desarrolladores](GUIA-DESARROLLADORES.md).

---

## Las pestañas (lo que ve el usuario)

### Inicio
- Saluda a la persona por su nombre (el dueño del token de Azure) y resume su día: reuniones, bugs, HUs y próxima reunión.
- Tiene un acceso a cada función de la app.

### 1. Actividades
- **Indicadores:** actividades del día, reuniones, bugs/HUs a tu cargo y horas registradas en RIPOR frente a la meta.
- **Bloques de la jornada:** resume las reuniones. Agrupa las que son a la misma hora (*en paralelo*) y las que se repiten,
  y marca como *continua* la que cubre a otras.
- **Estado de bugs y HUs:** cuántos hay en cada estado, con acceso directo a Notificar.
- **Filtros y búsqueda:** por tipo, texto o número.
- Lista tus **reuniones del día** y tus **bugs/HUs asignados** (estados En Planeación, En Curso y Entregado).
- **Estado:** selector para cambiarlo (1. En Planeacion, 2. En Curso, 3. Entregado, 4. Cerrado).
- **Asignado a:** buscador que trae a la persona actual. Busca en el equipo de Azure y en el directorio de Linktic.
- Antes de cambiar el estado o el asignado sale una **confirmación**; al confirmar, la lista se vuelve a pedir a Azure.
- *"cambiado hoy"* = el work item tuvo alguna modificación en Azure ese día.

### 2. Notificar estado de bugs
- Eliges **solo bugs o solo HUs** (no se mezclan) y la persona a mencionar.
- Se arma el mensaje y se envía al **space de Google Chat**.
- Opcional (activado por defecto), **pasar a QA en Azure**:
  - estado → `3. Entregado`
  - etiquetas `En Dev` / `En Frontend` / `En Backend` → `En QA`
  - solo bug: se asigna al **QA Asignado** del bug
  - solo HU: Etapa → `08. Pruebas en QA` (sin importar en cuál esté) y se asigna a la persona que elijas (obligatorio)
- Los que están en Planeación no aparecen aquí.

### 3. Tarea de bug en Azure DevOps
- Pegas el **PR**. La app toma el bug asociado como padre y arma la descripción con las secciones
  *Descripción* y *Testing* de la plantilla del PR
  (de *Testing* solo toma las casillas marcadas).
- Crea la **Task** con todos los campos obligatorios (sprint, área, horas, fechas, actividad), asignada a ti,
  la **cierra** y anota el bug en tu **tarea diaria**.
- Puedes adjuntar **imágenes de prueba**: se publican en la *Discusión* de la tarea creada.

### 4. Tarea para PR sin work items
- Igual que la anterior, para PRs **sin bug asociado**: la tarea cuelga de la HU del sprint (p. ej. "Sprint 52")
  y queda enlazada al PR.
- También admite imágenes de prueba, que van a la tarea creada.

### 5. Registrar horas en Riport
- Arma el resumen del día: **reuniones + bugs de la tarea diaria + lo que escribiste a mano**. Si el día ya se había reportado,
  reconoce lo que la app guardó en la tarea y no lo repite.
- Consulta a RIPOR si el día se puede reportar y cuántas horas quedan.
- Valida con RIPOR (`preparar_reporte`), muestra el resumen, **pide confirmación** y registra (`registrar_reporte`).
- Al registrar:
  1. la **descripción** de la tarea diaria en Azure se reemplaza por lo reportado, con los bugs, PRs y URLs como enlaces
     (si ese día no tiene tarea, se crea; las que agrupan varios días, hechas a mano, no se tocan);
  2. la tarea diaria se **cierra**;
  3. las **imágenes del día** se publican en su Discusión.
- **Imágenes del día:** se pueden ir agregando durante el día (archivo, arrastrar o Ctrl+V). Se guardan en
  `.data/evidencias/` y no se pierden al recargar o cerrar la app.
- **Evidencia (enlace):** si lo dejas vacío, se usa tu tarea diaria; si no existe, se crea al registrar.
- Lo registrado en RIPOR **solo se corrige o borra en la web de RIPOR**.

---

## Conceptos clave

| Concepto | Qué es |
|---|---|
| **Tarea diaria** | Task `Actividades_DD_Mes_<AZDO_DAILY_SUFFIX>` bajo la HU del sprint. La app la crea la primera vez que la necesita en el día y le va agregando líneas (bugs, PRs). Sus horas son las de la jornada: lun–jue 8.5 h, vie 8 h. |
| **HU del sprint** | User Story cuyo título es el nombre del sprint ("Sprint 52"). Es el padre de la tarea diaria y de las tareas de PR sin work items. Se puede fijar con `AZDO_SPRINT_STORY_ID`. |
| **Registro atrasado** | Si eliges otra fecha, las tareas se crean con el sprint y las fechas de ese día. |
| **Conector de RIPOR** | `~/ripor-mcp.mjs`, el conector oficial. La app lo ejecuta como proceso y le habla por MCP (JSON-RPC por stdin/stdout) con tu sesión de Linktic. Aplica las mismas reglas que la web. |
| **Apps Script de Calendar** | Script publicado con **tu** cuenta de Google que devuelve tus reuniones y busca personas del directorio. Evita tener que crear credenciales OAuth. |

---

## Flujo de datos (ejemplo: registrar horas)

```
Pestaña "Registrar horas"
   │  GET /api/riport?date=…        → tarea diaria (Azure) + estado del día (RIPOR)
   ▼
Editas la descripción y confirmas
   │  POST /api/riport
   ▼
Caso de uso "registrar el día"
   ├─► 1. RIPOR: registra las horas (si lo rechaza, termina aquí)
   ├─► 2. Azure: descripción en la tarea diaria (la crea si no existe) y la cierra
   └─► 3. Azure: publica las imágenes del día en la Discusión
```

---

## Configuración

**Del equipo:** `config/app.config.json` tiene los valores del proceso (estados, etiquetas, etapa de QA, jornada, límites).
Se versiona y es igual para todos. Si el proceso de Azure cambia, se edita ahí, sin tocar el código.

**Personal:** `.env` tiene los secretos y tus datos. Sus valores tienen prioridad sobre los del equipo.

| Variable | Para qué |
|---|---|
| `AZDO_ORG`, `AZDO_PROJECT`, `AZDO_TEAM` | Organización, proyecto y equipo de Azure DevOps |
| `AZDO_PAT` | Token personal (Work Items: Read & Write, Code: Read) |
| `AZDO_DAILY_SUFFIX` | Tu nombre para la tarea diaria (`Nombre_Apellido`) |
| `AZDO_BUG_STATES`, `AZDO_ACTIVITY_TYPES` | Estados y tipos que salen en Actividades |
| `AZDO_BUGS_QUERY_ID` | (Opcional) consulta guardada adicional |
| `AZDO_TASK_FINAL_STATE` | (Opcional) estado final de las tareas creadas; por defecto `4. Cerrado` |
| `AZDO_DELIVERED_STATE` | (Opcional) estado al pasar a QA; por defecto `3. Entregado` |
| `AZDO_SPRINT_STORY_ID` | (Opcional) fija la HU del sprint |
| `GOOGLE_CHAT_WEBHOOK_URL` | Webhook del space de Google Chat |
| `GOOGLE_CALENDAR_SCRIPT_URL`, `GOOGLE_CALENDAR_SCRIPT_TOKEN` | Apps Script de calendario y personas |
| `RIPOR_MCP_PATH`, `RIPOR_TASK_ID` | (Opcional) ruta del conector y tarea de RIPOR (por defecto 3036, "Tarea Personalizada") |
| `TIMEZONE` | Zona horaria (por defecto `America/Bogota`) |

---

## Cómo arrancarla

```bash
bash iniciar.sh      # primera vez: instala, pide el token, crea el .env y arranca
npm run dev          # siguientes veces (o volver a usar iniciar.sh)
npm run check        # revisar tipos y ejecutar las pruebas
```

Si RIPOR deja de reconocerte: `node ~/ripor-mcp.mjs login`.

---

## Principios de diseño

1. **Confirmar antes de cambiar.** Registrar en RIPOR, cambiar el estado o el asignado: siempre con confirmación.
2. **Nada se pierde si algo falla.** Si RIPOR guardó pero Azure falla, se avisa y no se repite el registro.
   Las imágenes solo se borran del disco cuando se publicaron bien.
3. **Las reglas las pone el sistema dueño.** RIPOR valida con sus propias reglas (el conector oficial);
   la app no intenta saltárselas.
4. **Datos personales, locales.** Cada persona tiene su `.env` y su sesión; no se comparten.
   `.env`, `.data/`, `mi-calendar-apps-script.js` y `node_modules` están en `.gitignore`: nunca los subas al repositorio.
