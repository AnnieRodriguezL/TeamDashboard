import { describe, expect, it } from "vitest";
import { atTime, dateIn, halfYearAround, workdayOf } from "../../src/core/domain/calendar-date";
import { notificationText } from "../../src/core/domain/notification";
import { parsePullRequestId, readSection } from "../../src/core/domain/pull-request";
import { findSprint } from "../../src/core/domain/sprint";
import { normalize, sameLabel } from "../../src/core/domain/text";
import { missingRequirements } from "../../src/core/domain/time-report";
import { config, timeReport } from "../support/fixtures";

const BOGOTA = "America/Bogota";

describe("fechas", () => {
  it("usa el día de la zona horaria, no el de UTC", () => expect(dateIn(new Date("2026-12-15T02:00:00Z"), BOGOTA)).toBe("2026-12-14"));
  it("convierte la hora local a UTC", () => expect(atTime("2026-12-14", "08:30", BOGOTA)).toBe("2026-12-14T13:30:00.000Z"));
  it("aplica la jornada de cada día", () => {
    expect(workdayOf("2026-12-14", config.workweek).hours).toBe(8.5);
    expect(workdayOf("2026-12-18", config.workweek).hours).toBe(8);
    expect(workdayOf("2026-12-19", config.workweek).hours).toBe(0);
  });
  it("el rango de búsqueda incluye enero siguiente y excluye el año anterior", () => {
    const { from, to } = halfYearAround("2026-12-31");
    expect(from > "2025-12-31" && to > "2027-01-15").toBe(true);
  });
});

it("compara etiquetas sin número, tildes ni mayúsculas", () => {
  expect(normalize("2. En Curso")).toBe("en curso");
  expect(sameLabel("1. En Planeacion", "en planeación")).toBe(true);
});

it("encuentra el sprint con inicio y fin inclusivos", () => {
  const sprint = { name: "S", path: "P\\S", startDate: "2026-11-24T00:00:00Z", finishDate: "2026-12-15T00:00:00Z" };
  expect(findSprint([sprint], "2026-12-15")).toBe(sprint);
  expect(findSprint([sprint], "2026-12-16")).toBeUndefined();
});

describe("pull requests", () => {
  it.each([["252167", 252167], ["#12", 12], ["https://x/pullrequest/34?a=1", 34], ["abc", null], ["", null]])(
    "lee el id de «%s»", (input, id) => expect(parsePullRequestId(input)).toBe(id));
  it("lee las secciones de la plantilla", () => {
    const markdown = "# 🧩 Descripción\nSe corrige **X**\n\n**Testing:** local\n- ok\n## Otro\nno";
    const { pullRequestTemplate: template } = config;
    expect(readSection(markdown, template.changes, template)).toBe("Se corrige X");
    expect(readSection(markdown, template.tests, template)).toBe("local\n- ok");
  });
  it("lee la plantilla del repositorio sin comentarios ni casillas sin marcar", () => {
    const markdown = [
      "## Descripción", "<!-- ¿Qué cambió y por qué?\nResumen. -->", "Se corrige el filtro de fechas", "",
      "## Work Items vinculados", "<!-- Usa formato AB#ID -->", "AB#123", "",
      "## Tipo de cambio", "- [x] 🐛 Bug fix", "",
      "## Testing", "", "- [x] Probado en navegador (Chrome + Edge mínimo)", "- [ ] Tests unitarios agregados/actualizados",
      "- [X] Flujo completo probado end-to-end manualmente", "",
      "## Screenshots / Videos (si aplica UI)", "<!-- Capturas -->",
    ].join("\n");
    const { pullRequestTemplate: template } = config;
    expect(readSection(markdown, template.changes, template)).toBe("Se corrige el filtro de fechas");
    expect(readSection(markdown, template.tests, template))
      .toBe("- Probado en navegador (Chrome + Edge mínimo)\n- Flujo completo probado end-to-end manualmente");
    expect(readSection("## Testing\n- [ ] nada", template.tests, template)).toBe("");
  });
});

it("indica qué le falta a un reporte", () => {
  expect(missingRequirements(timeReport(), config.ripor)).toEqual([]);
  expect(missingRequirements(timeReport({ hours: 0, description: "corta", evidenceUrl: "sin enlace" }), config.ripor)).toHaveLength(3);
  expect(missingRequirements(timeReport({ evidenceUrl: "" }), config.ripor)).toEqual([]);
});

it("arma el mensaje del chat con la mención y los enlaces", () => {
  const text = notificationText({
    kind: "HU", action: "se reasigna", hour: 9, recipient: { id: "99", name: "Luis" },
    items: [{ id: 1, url: "https://a/1", title: "Uno" }, { id: 2, url: "https://a/2", title: "Dos" }],
  });
  expect(text).toContain("Buenos días, se reasigna las siguientes HUs a <users/99>");
  expect(text).toContain("<https://a/1|HU 1>: Uno\n<https://a/2|HU 2>: Dos");
});
