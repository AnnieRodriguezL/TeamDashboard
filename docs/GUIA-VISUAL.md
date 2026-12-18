# Guía visual de TeamDashboard

Diseño de las pantallas del MVP (HU 1.3), hecho en **Google Stitch** con la identidad corporativa de LinkTIC. Sirve de referencia para implementar cada pantalla con las piezas base de `src/ui/components/ui` (ver [CODING_STANDARDS.md](../CODING_STANDARDS.md#estilos-y-diseño)).

**Proyecto en Stitch:** https://stitch.google.com/projects/2521374884465234957 (privado: solo lo ve quien tenga acceso).

## Identidad visual

Colores y tipografías tomados de **linktic.com** (identidad corporativa de LinkTIC). Los valores salen de `@theme` en `app/globals.css`; el diseño no introduce colores nuevos.

| Uso | Token | Valor |
|---|---|---|
| Fondo de la página | `canvas` | `#f4f8fb` |
| Tarjetas | `surface` | `#ffffff` |
| Texto | `ink` / `muted` | `#001d33` (azul marino) / `#4a5b6b` |
| Marca, acción principal | `brand` / `brand-strong` / `brand-soft` | `#172f93` / `#0f2070` / `#e3e8fb` |
| Acento | `accent` / `cyan` | `#0094ff` / `#01d9ff` |
| Completado | `leaf` / `leaf-strong` / `leaf-soft` | `#5cb85c` / `#2b7a3a` / `#e6f6e6` |
| Error | `danger` / `danger-soft` | `#c4254a` / `#fde6eb` |
| Advertencia | `warning` / `warning-soft` | `#8a5a00` / `#fff3d6` |
| Radios | `card` / `panel` / `control` | 16 / 12 / 10 px |
| Texto y controles | `font-sans` | Satoshi |
| Títulos (h1–h3) | `font-display` | Clash Display |

Notas: el azul vivo `#0094ff` no alcanza contraste AA con texto blanco, por eso la acción principal usa el azul `#172f93` y `#0094ff` queda para acentos. Los tonos `*-strong`, `danger` y `warning` son derivados para textos legibles. Stitch solo ofrece Google Fonts, así que las pantallas usan Space Grotesk (títulos) y Plus Jakarta Sans (texto) como equivalentes de Clash Display y Satoshi; el código usa las fuentes reales. Las fuentes se cargan desde Fontshare (gratuitas); no hay un manual de marca público, así que los valores se midieron en el sitio y conviene validarlos con diseño.

## Dirección visual

Estilo editorial y tecnológico, para no parecer un dashboard genérico:

- Título grande en cada pantalla, con la línea de tres puntos (`accent`, `cyan` y coral `#fa4362`) como sello de marca.
- Menos tarjetas con borde: bandas de color, separadores finos, espacio en blanco y jerarquía por tamaño de letra.
- Inicio con bloque héroe en azul marino, avance del sprint en cian, cifras grandes y reuniones como línea de tiempo.
- Actividades con encabezado de color por estado y franja coral en los bugs.
- Barra lateral azul marino con el ítem activo en cian; en móvil, barra inferior flotante.
- Login a pantalla dividida: azul marino con ilustración de puntos y líneas conectadas, y formulario en blanco.

## Pantallas

Cada una existe en **escritorio** y **móvil** (390 px). Todas comparten la barra lateral (Inicio, Actividades, Bugs, Informe de horas, Configuración) y la barra superior; en móvil, la barra lateral pasa a una barra de navegación inferior.

| Pantalla | Qué muestra | Estados diseñados |
|---|---|---|
| Login | Acceso con Google, solo cuentas corporativas | Error de cuenta fuera de la empresa |
| Inicio | Saludo, cuatro indicadores, reuniones del día, accesos directos | Sin reuniones |
| Actividades | Tablero por estado y tabla con acciones en lote | Vacío y cargando (esqueletos) |
| Bugs | Crear tarea de bug o de PR, con evidencias | Error de conexión con Azure, confirmación antes de escribir |
| Informe de horas | Jornada, bloques del día y registro en RIPOR | Día ya registrado, vacío, sesión de RIPOR vencida, confirmación irreversible |
| Configuración | Perfil, apariencia y conexiones | Conexión vencida |

## Vista de las pantallas

Imágenes renderizadas desde la exportación de Stitch (carpeta [`guia-visual/`](guia-visual/)). Si cambia el diseño en Stitch, hay que volver a exportarlas.

| Pantalla | Escritorio | Móvil (390 px) |
|---|---|---|
| Login | [![Login en escritorio](guia-visual/login-escritorio.png)](guia-visual/login-escritorio.png) | [![Login en móvil](guia-visual/login-movil.png)](guia-visual/login-movil.png) |
| Inicio | [![Inicio en escritorio](guia-visual/inicio-escritorio.png)](guia-visual/inicio-escritorio.png) | [![Inicio en móvil](guia-visual/inicio-movil.png)](guia-visual/inicio-movil.png) |
| Actividades | [![Actividades en escritorio](guia-visual/actividades-escritorio.png)](guia-visual/actividades-escritorio.png) | [![Actividades en móvil](guia-visual/actividades-movil.png)](guia-visual/actividades-movil.png) |
| Bugs | [![Bugs en escritorio](guia-visual/bugs-escritorio.png)](guia-visual/bugs-escritorio.png) | [![Bugs en móvil](guia-visual/bugs-movil.png)](guia-visual/bugs-movil.png) |
| Informe de horas | [![Informe de horas en escritorio](guia-visual/informe-horas-escritorio.png)](guia-visual/informe-horas-escritorio.png) | [![Informe de horas en móvil](guia-visual/informe-horas-movil.png)](guia-visual/informe-horas-movil.png) |
| Configuración | [![Configuración en escritorio](guia-visual/configuracion-escritorio.png)](guia-visual/configuracion-escritorio.png) | [![Configuración en móvil](guia-visual/configuracion-movil.png)](guia-visual/configuracion-movil.png) |

## Reglas al implementar

- Usar las piezas base (`Button`, `Card`, `Field`, `Input`, `Table`, `Badge`, `Alert`, `Stat`, `Tabs`, `EmptyState`, `Progress`); si falta una variante, agregarla a la pieza y a su story, no estilos sueltos.
- En móvil las tablas se muestran como fichas: `Table` y `TableRow` ya lo hacen con `max-md`.
- Toda acción que escribe en Azure o RIPOR pide confirmación (`confirmAction`).
- Los diseños son una guía visual: lo que se implementa son los criterios de aceptación de cada HU.
