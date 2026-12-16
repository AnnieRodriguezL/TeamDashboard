# Estándares de trabajo

Estado: **propuesta**, por aprobar en la reunión del 17/12/2026 · HUs: [issues del repositorio](https://github.com/norbeycorrea-dev/myTask/issues) · Código: [guía para desarrolladores](GUIA-DESARROLLADORES.md)

**Cómo leerlo:** 🤖 = se revisa automáticamente en cada PR ([HU 1.4](https://github.com/norbeycorrea-dev/myTask/issues/4)). 👤 = lo revisa una persona.

## 1. Roles

| Rol | Responsabilidad | Quién |
|---|---|---|
| Desarrollador | Construye, prueba y documenta su HU | Cada responsable |
| Revisor | Revisa y aprueba PRs de otros | Cualquiera con acceso al repositorio, menos el autor. A futuro se puede limitar a algunas personas |
| QA | Prueba, confirma y cierra bugs, aprueba el paso a producción | **Por definir** |
| Requerimientos | Define y ajusta las HUs | John definió la base. Desde ahí, cualquiera del equipo puede editarlas |
| Despliegue | Publica en producción | **Por definir** |

## 2. HUs

**Se puede empezar cuando** tiene responsable, criterios de aceptación claros, dependencias terminadas y diseño, si incluye pantalla.

**Está en Hecho cuando:**
- [ ] Cumple todos sus criterios de aceptación.
- [ ] El PR está aprobado e integrado en `develop`.
- [ ] QA la aprobó y no tiene bugs críticos abiertos.

**Estados:** Por hacer → En curso → En revisión → En QA → Hecho. Máximo una HU en curso por persona. Si algo te bloquea, avisa el mismo día y coméntalo en la HU.

**Cambios:** cualquiera del equipo puede editar las HUs, incluidos los criterios de aceptación. Las dependencias, el diseño y la fase los decide el equipo. Todo cambio de alcance se comenta en la HU: qué cambió, por qué y quién lo hizo.

## 3. Ramas y commits

| Rama | Ambiente | Regla |
|---|---|---|
| `feature/2.1-login`, `fix/123-tarea-duplicada` | Local | Sale de `develop` |
| `develop` | QA | Solo por PR |
| `main` | Producción | Solo por PR, con lo aprobado por QA |

Un error urgente sale de `main` como `fix/` y se lleva también a `develop`.

**Commits** 🤖: [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/), en español y con su HU o bug.

```
feat(login): valida el dominio de la empresa (HU 2.1)
fix(bugs): evita crear dos tareas (bug 123)
```

Tipos: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`.

## 4. Pull requests

- 👤 Una sola HU o bug por PR, lo más pequeño posible.
- 👤 Lo aprueba al menos una persona distinta del autor, idealmente en menos de un día hábil.
- 🤖 No se integra si fallan los tipos, las pruebas o la compilación.
- 👤 Los comentarios se responden o se corrigen antes de integrar.

```markdown
## HU o bug
## Qué cambió
## Cómo se probó
## Capturas (si cambia una pantalla)
## ¿Cambia la base de datos, la configuración o algo en Azure?
```

## 5. Código

Se parte de las reglas que myTask ya cumple. Javier las confirma o ajusta en la arquitectura ([HU 1.2](https://github.com/norbeycorrea-dev/myTask/issues/2)).

- 🤖 El núcleo (`src/core`) no depende de la interfaz ni de servicios externos.
- 🤖 TypeScript estricto y sin `any`.
- 🤖 Las peticiones HTTP van con axios, no con `fetch`.
- 🤖 Los estilos van con Tailwind, sin `style` en línea.
- 🤖 Las variables de entorno solo se leen en el contenedor.
- 👤 Todo dato que llega de afuera se valida con zod.
- 👤 Estados, etiquetas y límites del proceso van en `config/app.config.json`, no en el código.
- 👤 Código en inglés; comentarios y mensajes al usuario en español.
- 👤 Los cambios en la base de datos van siempre con una migración.

**Al migrar el tablero de José:** su código se adapta a estas reglas, por ejemplo nombres en inglés y axios. No se copia tal cual.

## 6. Pruebas

- 👤 Toda regla de negocio nueva lleva su prueba, y todo bug corregido lleva una que evite que vuelva. El revisor confirma que exista.
- 👤 Las pruebas no tocan Azure, Google ni RIPOR reales: usan simulaciones.
- 👤 El desarrollador prueba su HU contra los criterios antes de abrir el PR.
- 👤 En el ambiente de QA se usan tareas de prueba, porque los cambios en Azure son reales.

## 7. Bugs

| Prioridad | Cuándo | Atención |
|---|---|---|
| Crítica | No se puede usar la app, se pierden datos o se exponen credenciales | De inmediato; impide publicar |
| Alta | Falla una función principal | Antes de tomar otra HU |
| Media | Falla algo con alternativa | Dentro del MVP |
| Baja | Detalle visual o de texto | Cuando haya espacio |

Cualquiera reporta; QA confirma, pone la prioridad y cierra; corrige quien hizo la HU.

```markdown
## Pasos
## Resultado esperado
## Resultado actual
## Evidencia
## HU relacionada y ambiente
```

## 8. Seguridad y datos

- Ningún token, contraseña o `.env` va en el repositorio. Si se sube uno, se **revoca** de inmediato; borrarlo no basta.
- Los tokens de Azure se guardan cifrados y no llegan al navegador ni a los registros de errores.
- Las sesiones de RIPOR nunca salen del computador de cada persona.
- Toda ruta `/api` valida sesión y permisos en el servidor, salvo las del login.
- La app pide confirmación antes de registrar en RIPOR, pasar a QA, crear tareas o editar varias HUs a la vez. Los cambios simples, como mover una HU, se guardan de inmediato y se pueden deshacer.
- Los cambios en Azure se hacen con el token de cada persona, nunca con uno compartido.

## 9. Publicar en producción

- [ ] QA aprobó lo que se va a publicar.
- [ ] No hay bugs críticos abiertos.
- [ ] Hay copia de la base de datos.
- [ ] Se sabe cómo volver a la versión anterior.
- [ ] Después de publicar, se prueba entrar, ver el tablero y sincronizar.

No se publica los viernes en la tarde ni antes de un festivo, salvo un error crítico.
