import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Reglas de CODING_STANDARDS.md que se comprueban en cada commit (`npm run validate-standards`).
 * Los códigos R1–R5 remiten a la tabla de reglas de ese documento; las dependencias entre capas están en architecture.test.ts.
 */
const ROOT = path.resolve(__dirname, "..");

const listFiles = (folder: string, pattern: RegExp) =>
  readdirSync(path.join(ROOT, folder), { recursive: true, encoding: "utf8" })
    .map((name) => path.posix.join(folder, name.replaceAll("\\", "/")))
    .filter((file) => pattern.test(file));

/** Código sin comentarios, para no marcar como error lo que solo se menciona en un comentario. */
const codeOf = (file: string) =>
  readFileSync(path.join(ROOT, file), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");

const sources = [...listFiles("src", /\.tsx?$/), ...listFiles("app", /\.tsx?$/)];
const uiPieces = listFiles("src/ui/components/ui", /\.tsx$/).filter((file) => !file.endsWith(".stories.tsx"));

describe("estándares de código", () => {
  it("R1: los archivos de src se nombran en kebab-case", () =>
    expect(listFiles("src", /\.tsx?$/).filter((file) => !/\/[a-z0-9]+(-[a-z0-9]+)*(\.stories)?\.tsx?$/.test(file))).toEqual([]));

  it("R2: src no usa export default (salvo las stories, que Storybook lo exige); todo se exporta por nombre", () =>
    expect(
      listFiles("src", /\.tsx?$/).filter((file) => !file.endsWith(".stories.tsx") && /\bexport\s+default\b/.test(codeOf(file))),
    ).toEqual([]));

  it("R3: los colores salen del tema, no se escriben en hexadecimal", () =>
    expect(sources.filter((file) => /["'`]#[0-9a-fA-F]{3,8}["'`]/.test(codeOf(file)))).toEqual([]));

  it("R4: cada pieza base de src/ui/components/ui tiene su story", () =>
    expect(uiPieces.filter((file) => !existsSync(path.join(ROOT, file.replace(/\.tsx$/, ".stories.tsx"))))).toEqual([]));

  it("R5: las piezas base no aceptan className", () =>
    expect(uiPieces.filter((file) => /ComponentProps<[^>]+>/.test(codeOf(file)) && !/Omit<ComponentProps/.test(codeOf(file)))).toEqual([]));
});
