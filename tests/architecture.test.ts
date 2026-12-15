import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/** Reglas del proyecto que se comprueban en cada ejecución de las pruebas. */
const ROOT = path.resolve(__dirname, "..");

type SourceFile = { name: string; code: string; imports: string[] };

const importsOf = (code: string) =>
  [...code.matchAll(/(?:from|import)\s*\(?\s*"([^"]+)"/g)].map(([, source]) => source);

function resolveImport(file: string, source: string): string {
  if (source.startsWith("@/")) return source.slice(2);
  if (!source.startsWith(".")) return source;
  return path.posix.join(path.posix.dirname(file), source);
}

const files: SourceFile[] = ["app", "src"].flatMap((folder) =>
  readdirSync(path.join(ROOT, folder), { recursive: true, encoding: "utf8" })
    .filter((name) => /\.tsx?$/.test(name))
    .map((name) => {
      const file = path.posix.join(folder, name.replaceAll("\\", "/"));
      const code = readFileSync(path.join(ROOT, file), "utf8");
      return { name: file, code, imports: importsOf(code).map((source) => resolveImport(file, source)) };
    }));

const inside = (folder: string) => files.filter((file) => file.name.startsWith(folder));

/** Archivos de una carpeta que importan algo fuera de lo permitido. */
const violations = (folder: string, allowed: RegExp) =>
  inside(folder).flatMap(({ name, imports }) => imports.filter((source) => !allowed.test(source)).map((source) => `${name} → ${source}`));

const matching = (pattern: RegExp) => files.filter(({ code }) => pattern.test(code)).map(({ name }) => name);

describe("dependencias entre capas", () => {
  it("el dominio solo depende del dominio", () => expect(violations("src/core/domain", /^src\/core\/domain\//)).toEqual([]));
  it("los puertos solo dependen del dominio", () => expect(violations("src/core/ports", /^src\/core\/domain\//)).toEqual([]));
  it("los casos de uso solo dependen del núcleo", () => expect(violations("src/core/application", /^src\/core\//)).toEqual([]));
  it("la interfaz no conoce la infraestructura ni los puertos", () =>
    expect(inside("src/ui").flatMap(({ name, imports }) =>
      imports.filter((source) => /^src\/(infrastructure|core\/ports)\//.test(source)).map((source) => `${name} → ${source}`))).toEqual([]));
  it("la infraestructura no conoce la interfaz", () =>
    expect(inside("src/infrastructure").filter(({ imports }) => imports.some((source) => source.startsWith("src/ui/")))).toEqual([]));
});

describe("reglas de código", () => {
  it("no se usa any", () => expect(matching(/(?::|<|\bas|=|\||,)\s*any\b(?!\w)/)).toEqual([]));
  it("no se usa fetch: las peticiones van con axios", () => expect(matching(/(?<![\w.])fetch\s*\(/)).toEqual([]));
  it("las variables de entorno solo se leen en el contenedor", () =>
    expect(matching(/process\.env/)).toEqual(["src/infrastructure/container.ts"]));

  it("los estilos van en clases de Tailwind, no en línea", () => expect(matching(/\bstyle=\{/)).toEqual([]));
  it("globals.css solo tiene el tema y la base: ninguna clase propia", () =>
    expect(readFileSync(path.join(ROOT, "app/globals.css"), "utf8").match(/^\s*\.[a-z][\w-]*/gm)).toBeNull());
});
