# myTask: tareas → Azure DevOps → Riport

App local que junta tus bugs y HUs de Azure DevOps y tus reuniones de Google Calendar. Con ella puedes:

- cambiar el estado o el asignado de tus bugs y HUs,
- notificar al equipo en Google Chat y pasar los elementos a QA,
- crear las tareas en el sprint actual con sus imágenes de prueba,
- registrar tus horas en RIPOR.

Los estándares de código están en [CODING_STANDARDS.md](CODING_STANDARDS.md) y se validan antes de cada commit.

Para la explicación completa del proyecto (estructura, por qué está hecho así, flujos y configuración), mira
[docs/PROYECTO.md](docs/PROYECTO.md); también está en la app, en la pestaña **Documentación**.

## Inicio rápido

Necesitas **Node.js 20 o superior** (https://nodejs.org). En la carpeta del proyecto ejecuta:

```bash
bash iniciar.sh
```

La primera vez el script:

1. instala las dependencias,
2. te pide tu **token de Azure DevOps** y tu **nombre** (`Nombre_Apellido`) y crea el `.env`,
3. te explica cómo conectar Google Calendar (opcional),
4. ofrece descargar el conector de RIPOR e iniciar sesión,
5. arranca la app y abre http://localhost:3000.

Las siguientes veces solo arranca la app. Para detenerla: `Ctrl+C`.

> En Windows, ejecútalo desde **Git Bash** (viene con Git para Windows).

### Token de Azure DevOps

Créalo en https://dev.azure.com/Linktic/_usersSettings/tokens con los permisos:

- **Work Items: Read & Write**
- **Code: Read** (para leer los PRs)

### Google Calendar (opcional)

Las reuniones se leen con un Google Apps Script publicado con **tu** cuenta, así ves tu propio calendario:

1. El script de inicio crea `mi-calendar-apps-script.js` con tu token ya puesto.
2. En https://script.google.com → **Nuevo proyecto**, pega todo ese archivo.
3. **Implementar → Nueva implementación → Aplicación web**: Ejecutar como **Yo**, acceso **Cualquier usuario de Linktic**.
4. Copia la URL que termina en `/exec` en `GOOGLE_CALENDAR_SCRIPT_URL` del `.env` y reinicia la app.

No pegues el _ID de implementación_ en el `.env`: solo la URL.

El mismo script busca personas del directorio de Linktic, para mencionarlas en Google Chat y para reasignar en
**Actividades**. Para eso, en el editor del script: **Servicios (+) → People API → Añadir**, y vuelve a implementar
(**Gestionar implementaciones → editar → Nueva versión**).

### RIPOR

La pestaña de horas usa el conector oficial de RIPOR (`~/ripor-mcp.mjs`) con tu sesión de Linktic. Si no lo tienes,
el script de inicio lo descarga. Si RIPOR deja de reconocerte: `node ~/ripor-mcp.mjs login`.

## Cómo compartir el proyecto

Comparte la carpeta **sin** `node_modules`, `.next`, `.data`, `.env` ni `mi-calendar-apps-script.js`:

- `.env` tiene tu token personal de Azure: cada persona crea el suyo con `iniciar.sh`.
- `.data` tiene tu sesión de Google y las imágenes de prueba del día.
- `node_modules` copiado en un .zip pierde los permisos y falla con `Permission denied` (el script lo repara si pasa).

Con git ya están excluidos en `.gitignore`.

## Pestañas

- **Inicio**: saludo con tu nombre, resumen del día y accesos a cada función.
- **Actividades**: tus reuniones del día y tus bugs y HUs asignados. Salen los de los estados de `AZDO_BUG_STATES`
  (y los de la consulta guardada opcional `AZDO_BUGS_QUERY_ID`), y siempre los que están en _En Planeación_.
  - Arriba, los indicadores del día, los bloques de la jornada y el avance por estado. La lista se filtra por tipo, texto o número.
  - **Estado**: selector para cambiarlo (En Planeación, En Curso, Entregado, Cerrado).
  - **Asignado a**: buscador con la persona actual; busca en el equipo de Azure y en el directorio de Linktic.
  - Los dos cambios piden confirmación y, al guardarse, la lista se vuelve a pedir a Azure.
  - _"cambiado hoy"_ = el work item tuvo alguna modificación en Azure ese día.
- **Notificar estado de bugs**: arma y envía un mensaje al space de Google Chat (`GOOGLE_CHAT_WEBHOOK_URL`).
  - Se eligen solo bugs o solo HUs (no se mezclan); los que están en Planeación no salen aquí.
  - Opcional (activado por defecto), **pasar a QA en Azure**:
    - estado `3. Entregado`;
    - quita `En Dev` / `En Frontend` / `En Backend` y pone `En QA`;
    - en bugs, asigna al **QA Asignado** del bug;
    - en HUs, Etapa → `08. Pruebas en QA` (sin importar en cuál esté) y asigna a la persona que elijas (obligatorio).
- **Tarea de bug en Azure DevOps**: con el id o enlace del PR toma el bug asociado como padre y la descripción del
  PR. Crea la tarea asignada a ti en el sprint, la cierra y anota el bug en tu tarea diaria
  `Actividades_DD_Mes_<tu nombre>`. Las **imágenes de prueba** que agregues van a la Discusión de la tarea creada.
- **Tarea para PR sin work items**: para PRs sin bug asociado. Crea la tarea bajo la HU del sprint, la asocia al PR,
  la cierra y la anota en la tarea diaria. También admite imágenes de prueba para la tarea creada.
- **Registrar horas en Riport**: arma el resumen del día (reuniones + tarea diaria), lo valida con RIPOR, pide
  confirmación y lo registra. Al registrar:
  - la descripción de la tarea diaria se reemplaza por lo reportado, con bugs, PRs y URLs como enlaces
    (si ese día no tiene tarea diaria, se crea; las tareas que agrupan varios días, hechas a mano, no se tocan);
  - la tarea diaria se cierra;
  - las **imágenes de prueba del día** se publican en su Discusión.

  Las imágenes se pueden ir agregando durante el día (archivo, arrastrar o Ctrl+V). Se guardan en
  `.data/evidencias/` y no se pierden al recargar. Lo registrado solo se corrige en la web de RIPOR.

- **Documentación**: muestra [docs/PROYECTO.md](docs/PROYECTO.md) y la [guía para desarrolladores](docs/GUIA-DESARROLLADORES.md).

## Configuración

- [config/app.config.json](config/app.config.json): valores del proceso, iguales para todo el equipo (estados, etiquetas, jornada, límites).
- `.env`: tus secretos y datos personales. Sus valores tienen prioridad. Los opcionales más usados:

| Variable                | Por defecto    | Para qué                                         |
| ----------------------- | -------------- | ------------------------------------------------ |
| `AZDO_TASK_FINAL_STATE` | `4. Cerrado`   | Estado final de las tareas creadas               |
| `AZDO_DELIVERED_STATE`  | `3. Entregado` | Estado al pasar a QA desde Notificar             |
| `AZDO_SPRINT_STORY_ID`  | —              | Fija la HU del sprint (padre de la tarea diaria) |
| `RIPOR_TASK_ID`         | `3036`         | Tarea de RIPOR ("Tarea Personalizada")           |

La lista completa, con las opcionales, está en [docs/PROYECTO.md](docs/PROYECTO.md).

## Desarrollo

El proyecto usa arquitectura hexagonal. Antes de cambiar algo, lee la
[guía para desarrolladores](docs/GUIA-DESARROLLADORES.md): explica las capas, las reglas de código y cómo agregar una funcionalidad.

```bash
npm run dev      # arrancar
npm run check    # tipos + pruebas (antes de cada commit)
npm run build    # compilación de producción
```
