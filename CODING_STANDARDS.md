# Estándares de Codificación - TeamDashboard

Convenciones de nomenclatura, estructura y código de **TeamDashboard**, basado en **Next.js 15 + React 19 + TypeScript + Tailwind 4** con **arquitectura hexagonal**. Sigue el mismo formato de los estándares de los repos de Fiduprevisora (PPA, Portal FIC), adaptado a esta tecnología. La explicación de por qué el proyecto está hecho así está en [docs/GUIA-DESARROLLADORES.md](./docs/GUIA-DESARROLLADORES.md).

> 🤖 **Las reglas R1–R5 se validan antes de cada commit** (`npm run validate-standards`) y las dependencias entre capas en `tests/architecture.test.ts`. Lo demás se revisa en el PR.

## Lo esencial

|     | Estándar                                                                                                   | Regla        |
| --- | ---------------------------------------------------------------------------------------------------------- | ------------ |
| 🏛️  | Las dependencias apuntan al núcleo (`src/core`); la interfaz no conoce la infraestructura ni los puertos   | Arquitectura |
| 🏷️  | Archivos de `src/` en `kebab-case`: `activity-table.tsx`, `use-activity-changes.ts`                        | R1           |
| 📤  | Exportar por nombre; `export default` solo en las stories y en las páginas y rutas de `app/`               | R2           |
| 🎨  | Colores, radios y fuentes salen del tema (`@theme` en `app/globals.css`), nunca en hexadecimal             | R3           |
| 🧱  | Toda pieza base de `src/ui/components/ui` tiene su story en el mismo directorio                            | R4           |
| 🔒  | Las piezas base no aceptan `className`: se les agrega una variante                                         | R5           |
| 🔢  | Nada del proceso escrito a mano: estados, etiquetas, horas, límites y URLs van en `config/app.config.json` | Revisión     |
| 🧪  | Todo archivo de `core` nace con su prueba, sin red                                                         | Revisión     |
| 🚫  | Sin `any` y sin `fetch`: lo externo entra como `unknown` y se valida con zod; las peticiones van con axios | Arquitectura |

## Índice

| Diseño                                                   | Código                                                             | Proceso                                                            |
| -------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| 🏛️ [Arquitectura hexagonal](#arquitectura-hexagonal)     | 🖥️ [Patrones de interfaz](#patrones-de-interfaz)                   | 🛡️ [Calidad y seguridad](#calidad-y-seguridad)                     |
| 🎯 [Nomenclatura de archivos](#nomenclatura-de-archivos) | 🎨 [Estilos y diseño](#estilos-y-diseño)                           | 🔄 [Commits y Git](#commits-y-git)                                 |
| 🗂️ [Estructura de carpetas](#estructura-de-carpetas)     | 🔢 [Constantes y configuración](#constantes-y-configuración)       | 📝 [Historias de usuario e issues](#historias-de-usuario-e-issues) |
|                                                          | 🔤 [Reglas TypeScript](#reglas-typescript)                         | 🤖 [Validación automática](#validación-automática)                 |
|                                                          | 📦 [Organización de importaciones](#organización-de-importaciones) | ✅ [Checklist antes de commit](#checklist-antes-de-commit)         |

---

## Arquitectura hexagonal

Las reglas del negocio están en el centro y no saben que existen Azure, Next.js ni React.

### Regla de dependencias por capa

| Capa               | Carpeta                | Puede importar de            | NO puede importar de                        |
| ------------------ | ---------------------- | ---------------------------- | ------------------------------------------- |
| **Domain**         | `src/core/domain`      | Solo domain                  | Ports, application, infrastructure, ui, app |
| **Ports**          | `src/core/ports`       | Domain                       | Application, infrastructure, ui, app        |
| **Application**    | `src/core/application` | Todo `src/core`              | Infrastructure, ui, app                     |
| **Infrastructure** | `src/infrastructure`   | Core                         | Ui                                          |
| **Ui**             | `src/ui`               | Domain y application (tipos) | Infrastructure y ports                      |
| **Rutas**          | `app/api`              | Core, infrastructure         | Ui                                          |

### Responsabilidad de cada capa

| Capa                  | Responsabilidad                                                                                                        | No hace                                  |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| 🧬 **Domain**         | Reglas y cálculos puros del proceso                                                                                    | No sabe de red, disco ni UI              |
| 🔌 **Ports**          | Interfaces de lo que el núcleo necesita de afuera                                                                      | No implementa nada                       |
| ⚙️ **Application**    | Casos de uso: los pasos de cada proceso, con los puertos recibidos por constructor                                     | No conoce clases concretas               |
| 🏗️ **Infrastructure** | Adaptadores (Azure, RIPOR, Google, disco), configuración y `container.ts`, único lugar que une puertos con adaptadores | No tiene reglas del negocio              |
| 🎨 **Ui**             | Pantallas, componentes, hooks y cliente HTTP del navegador                                                             | Nunca llama a Azure ni a los adaptadores |
| 🛣️ **Rutas**          | Validan la entrada con zod y llaman a un caso de uso                                                                   | No tienen reglas del negocio             |

### Flujo de una petición

```
Pantalla (ui/features) → cliente HTTP (ui/api) → ruta (app/api) → caso de uso (core/application)
   → puerto (core/ports) → adaptador (infrastructure) → sistema externo
```

[↑ Volver al índice](#índice)

---

## Nomenclatura de archivos

| Tipo                   | Formato                                   | Carpeta                         | ✅ Correcto                        | ❌ Incorrecto              |
| ---------------------- | ----------------------------------------- | ------------------------------- | ---------------------------------- | -------------------------- |
| **Regla de dominio**   | `kebab-case.ts`                           | `src/core/domain/`              | `qa-handoff.ts`                    | `QaHandoff.ts`             |
| **Puerto**             | `kebab-case.ts`, interfaz en `PascalCase` | `src/core/ports/`               | `work-items.ts` → `WorkItemWriter` | `IWorkItemWriter.ts`       |
| **Caso de uso**        | `verbo-objeto.ts`, clase en `PascalCase`  | `src/core/application/`         | `change-state.ts` → `ChangeState`  | `change-state-use-case.ts` |
| **Adaptador**          | `sistema-objeto.ts`                       | `src/infrastructure/[sistema]/` | `azure-work-items.ts`              | `AzureWorkItemsImpl.ts`    |
| **Mapper / esquema**   | `*-mapper.ts`, `schemas.ts`               | `src/infrastructure/[sistema]/` | `work-item-mapper.ts`              | `mapper.ts`                |
| **Ruta HTTP**          | `route.ts`                                | `app/api/[recurso]/`            | `app/api/azure/state/route.ts`     | `state.ts`                 |
| **Cliente HTTP (ui)**  | `kebab-case.ts`                           | `src/ui/api/`                   | `work-items.ts`                    | `workItemsApi.ts`          |
| **Pieza base**         | `kebab-case.tsx` + `.stories.tsx`         | `src/ui/components/ui/`         | `badge.tsx`, `badge.stories.tsx`   | `Badge.tsx`                |
| **Pieza compartida**   | `kebab-case.tsx`                          | `src/ui/components/`            | `image-dropzone.tsx`               | `ImageDropzone.tsx`        |
| **Pantalla / pestaña** | `[nombre]-tab.tsx`                        | `src/ui/features/[feature]/`    | `activities-tab.tsx`               | `Activities.tsx`           |
| **Hook**               | `use-[nombre].ts`                         | `src/ui/hooks/` o del feature   | `use-day.ts`                       | `useDay.ts`, `day-hook.ts` |
| **Prueba**             | `[archivo-fuente].test.ts`                | `tests/[capa]/`                 | `tests/domain/qa-handoff.test.ts`  | `qa-handoff.spec.ts`       |

> **Nombres dentro del código**: componentes, clases y tipos en `PascalCase`; funciones, variables y props en `camelCase`; constantes de módulo en `UPPER_SNAKE_CASE`. Código en inglés; comentarios y mensajes al usuario en español.

[↑ Volver al índice](#índice)

---

## Estructura de carpetas

```
config/app.config.json      Valores del proceso (estados, etiquetas, jornada, límites, URLs)
app/                        Páginas y rutas HTTP de Next.js
  api/**/route.ts           Rutas: validan y llaman a un caso de uso
  globals.css               Tema (@theme) y elementos HTML base
src/
  core/
    domain/                 Reglas puras
    ports/                  Interfaces de lo que el núcleo necesita
    application/            Casos de uso
  infrastructure/
    container.ts            Une cada puerto con su adaptador (único lector de process.env)
    config/ http/           Configuración validada y cliente axios
    azure/ ripor/ google/ storage/
  ui/
    api/                    Llamadas a /api con axios
    layout/                 Menú lateral y barra superior
    components/ui/          Piezas base (Button, Card, Field, Table, Badge…) con su story
    components/ hooks/ lib/ Otras piezas compartidas
    features/[feature]/     Una carpeta por pestaña
tests/                      Pruebas por capa, con Azure y RIPOR simulados en memoria
.storybook/                 Configuración del catálogo de piezas base
```

### ¿Dónde pongo mi código?

| Si es…                             | Va en…                                                    |
| ---------------------------------- | --------------------------------------------------------- |
| Una regla o un cálculo             | `core/domain`                                             |
| Una secuencia de pasos             | `core/application`                                        |
| Algo que se le pide a otro sistema | `core/ports` (interfaz) e `infrastructure` (cómo se hace) |
| Un valor del proceso               | `config/app.config.json`                                  |
| Un secreto o dato personal         | `.env`                                                    |
| Un color, radio o fuente           | `@theme` en `app/globals.css`                             |
| Una pieza visual reutilizable      | `ui/components/ui`, con su story                          |
| Una pantalla                       | `ui/features/<nombre>`                                    |

[↑ Volver al índice](#índice)

---

## Patrones de interfaz

### Principio general: pantalla delgada

La pantalla arma piezas y pinta; la lógica va en un hook o en un caso de uso.

- El JSX no calcula: sin cálculos, filtros ni reglas de negocio dentro del `return`. Eso va en un hook `use-*.ts` o en `core/domain`.
- Una pantalla no conoce URLs ni Azure: llama a una función de `ui/api`.
- Todo lo que escribe en Azure o RIPOR pide confirmación antes (`confirmAction`).
- Cada pantalla contempla los estados **cargando**, **vacío**, **error** y **sin permiso** (ver [Estilos y diseño](#estilos-y-diseño)).

### Retorno de un hook

Lo que devuelve un hook se agrupa y ordena en el `return`, del nombre más corto al más largo dentro de cada grupo:

```ts
return {
  // Data
  day,
  team,
  loading,
  // Methods
  refresh,
  changeState,
};
```

### Props y tipos

- Props tipadas; el tipo se llama `Props` si es de un solo componente.
- Un componente de `ui/components/ui` nunca recibe `className` (R5): si necesita otra apariencia, se agrega una `variant`.
- Lógica no trivial (más de una condición o cálculo) siempre en un hook, no en el componente.

[↑ Volver al índice](#índice)

---

## Estilos y diseño

Todo el estilo vive en **Tailwind**, junto al componente, y todos los valores salen del tema.

| Qué                               | Dónde                                                                                 |
| --------------------------------- | ------------------------------------------------------------------------------------- |
| Colores, radios, fuentes, sombras | Bloque `@theme` de `app/globals.css` (`--color-brand` crea `bg-brand`, `text-brand`…) |
| Apariencia de una pieza           | Variantes en la propia pieza (`VARIANTS`, `SIZES`), con nombres de clase completos    |
| Unir clases condicionales         | `cx(...)` de `ui/lib/cx.ts`                                                           |
| Elementos HTML base               | `@layer base` de `app/globals.css`                                                    |

```tsx
// ✅ Variantes como objeto, clases completas
const VARIANTS = { primary: "bg-brand text-white", ghost: "text-brand" } as const;

// ❌ Tailwind no detecta clases armadas con plantillas
className={`bg-${color}`}
```

- Sin `style={}` en línea y sin clases propias en `globals.css`.
- Colores siempre del tema (`bg-brand`, `text-danger`…), no en hexadecimal (R3).
- Cada pantalla se diseña en **escritorio y móvil**, con estados vacío, cargando, error y sin permiso.
- Las piezas base se documentan en **Storybook** (`npm run storybook`, puerto 6006). Toda pieza nueva en `ui/components/ui` lleva su story (R4) con una historia por variante.
- Accesibilidad: foco visible, contraste del tema, `aria-label` en controles sin texto.

[↑ Volver al índice](#índice)

---

## Constantes y configuración

**Regla**: si un valor tiene significado para el negocio o se repite, no se escribe a mano.

| Valor                                                            | Dónde                                                                 |
| ---------------------------------------------------------------- | --------------------------------------------------------------------- |
| Estado, etiqueta, hora, límite o URL del proceso                 | `config/app.config.json`, validado con zod en `infrastructure/config` |
| Detalle técnico de un protocolo (`System.Title`, versión de MCP) | Constante `UPPER_SNAKE_CASE` junto a su adaptador                     |
| Opciones fijas de un selector                                    | Constante `as const` junto al feature                                 |
| Secreto o dato personal                                          | `.env` (se lee solo en `container.ts`)                                |
| Etiqueta que aparece una sola vez                                | En el JSX                                                             |

- `UPPER_SNAKE_CASE`, en inglés, con el nombre de lo que significa y no de lo que vale.
- Valores relacionados en un objeto `as const`, que además da el tipo.
- Una función no es una constante: va en un hook o en el dominio.

[↑ Volver al índice](#índice)

---

## Reglas TypeScript

- **Prohibido `any`**: lo que llega de afuera es `unknown` hasta que un esquema de zod lo valida.
- **Prohibido `fetch`**: las peticiones van con axios (`ExternalService` en el servidor, `ui/api/http.ts` en la interfaz).
- Variables y parámetros sin usar: se eliminan, o se prefijan con `_` si el contrato los exige.
- Funciones exportadas con tipo de retorno explícito cuando no sea evidente.
- Errores esperados como `AppError`, con su mensaje escrito para el usuario.

[↑ Volver al índice](#índice)

---

## Organización de importaciones

Orden de los bloques, separados por una línea en blanco:

1. React y Next
2. Librerías externas
3. Core (`@/src/core/...`)
4. Infraestructura (solo en rutas y contenedor)
5. Ui (piezas, hooks y api)
6. Relativos del mismo directorio

Dentro de cada bloque, de la línea más larga a la más corta. Esta convención se revisa en el PR; no la valida el hook.

[↑ Volver al índice](#índice)

---

## Calidad y seguridad

- `npm run check` (tipos, lint y pruebas) pasa antes de cada push.
- Pruebas sin red: Azure y RIPOR se simulan con `FakeAzure` y compañía (`tests/support`). La lógica de `core` lleva su prueba; la interfaz prueba sus reglas en el dominio.
- Nunca subas `.env`, `.data/` ni `mi-calendar-apps-script.js`.
- El navegador solo recibe lo que define `UiConfig`: no agregues secretos.
- Los errores de axios incluyen las credenciales de la petición: `ExternalService` los traduce y nunca los propaga.
- Dependencias: versiones fijas; una nueva dependencia se justifica en el PR.
- Para revisar en el PR: capa correcta, sin lógica en el JSX, sin valores a mano, estados vacío/error contemplados, prueba del caso nuevo.

[↑ Volver al índice](#índice)

---

## Commits y Git

Formato **Conventional Commits**, descripción en inglés:

```bash
<tipo>(<área>): <descripción>

# Ejemplos
feat(ui): add hours summary to the report tab
fix(infra): retry Azure tag verification once
refactor(core): move day blocks rules to domain
docs(docs): adapt coding standards from PPA
```

- **Áreas**: `ui`, `core`, `infra`, `api`, `config`, `deps`, `docs`, `test`, `design`, `ci`. `commitlint` advierte si falta o no es una de ellas.
- Un commit por área: si el cambio toca core y ui, son dos commits.
- Commit guiado: `npm run commit`.

### Ramas y Pull Requests

- La rama `master` está protegida: no se sube directo. Todo entra por PR con **2 aprobaciones** y revisión de los Code Owners (`.github/CODEOWNERS`).
- Rama: `feat/…`, `fix/…`, `chore/…`, `docs/…`.
- **Título del PR** (mismo formato que CORE de Fidu): `Tipo: [DEV][HU####] Módulo - Descripción`. Sin HU, se omite `[HU####]`.
  - `Feature: [DEV][HU 2.1] Login - Acceso con cuenta corporativa`
  - `Refactor: [DEV] Informe de horas - Separación del cálculo de jornada`
- Usa la plantilla `.github/PULL_REQUEST_TEMPLATE.md`.

[↑ Volver al índice](#índice)

---

## Historias de usuario e issues

- Título de la HU: `[HU X.Y] Descripción`, sin `(back)` ni `(front)`: una HU cubre ambos lados.
- Cuerpo: `## Historia`, `## Criterios de aceptación` (lista de verificación), `## Depende de` y `## Notas`.
- Los bugs usan la plantilla de incidente con título `[Bug] …`.
- Plantillas en `.github/ISSUE_TEMPLATE/`.

[↑ Volver al índice](#índice)

---

## Validación automática

| Hook         | Qué ejecuta                                                                      |
| ------------ | -------------------------------------------------------------------------------- |
| `pre-commit` | `lint-staged` (ESLint y Prettier sobre lo staged) y `npm run validate-standards` |
| `commit-msg` | `commitlint` (Conventional Commits)                                              |
| `pre-push`   | `npm run check` (tipos, lint y pruebas)                                          |

### Reglas

| Código | Regla                                                                                                       | Dónde se valida              |
| ------ | ----------------------------------------------------------------------------------------------------------- | ---------------------------- |
| R1     | Archivos de `src/` en `kebab-case`                                                                          | `tests/standards.test.ts`    |
| R2     | Sin `export default` en `src/` (salvo stories)                                                              | `tests/standards.test.ts`    |
| R3     | Sin colores en hexadecimal en el código                                                                     | `tests/standards.test.ts`    |
| R4     | Cada pieza base tiene su story                                                                              | `tests/standards.test.ts`    |
| R5     | Las piezas base no aceptan `className`                                                                      | `tests/standards.test.ts`    |
| —      | Dependencias entre capas, sin `any`, sin `fetch`, `process.env` solo en el contenedor, sin `style` en línea | `tests/architecture.test.ts` |

Comandos: `npm run validate-standards`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run check`, `npm run format`, `npm run storybook`.

[↑ Volver al índice](#índice)

---

## Checklist antes de commit

- [ ] El código está en la capa que le corresponde
- [ ] Sin lógica del negocio en el JSX ni en las rutas
- [ ] Sin valores del proceso escritos a mano
- [ ] Piezas base nuevas con su story
- [ ] Estados cargando, vacío, error y sin permiso contemplados; probado en móvil
- [ ] Prueba del caso nuevo en `tests/`
- [ ] `npm run check` pasa
- [ ] Commit con formato `tipo(área): descripción`
