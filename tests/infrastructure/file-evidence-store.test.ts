import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { FileEvidenceStore } from "../../src/infrastructure/storage/file-evidence-store";

const DATE = "2026-12-14";
let folder: string;
let store: FileEvidenceStore;

beforeEach(async () => {
  folder = await mkdtemp(path.join(os.tmpdir(), "evidencias-"));
  store = new FileEvidenceStore(folder, { now: () => new Date(1000) });
});
afterEach(() => rm(folder, { recursive: true, force: true }));

it("guarda, lee y borra las imágenes de un día", async () => {
  await store.add(DATE, { name: "mi captura.PNG", type: "image/png", data: new Uint8Array([1, 2]) });
  expect((await store.list(DATE)).map((image) => image.name)).toEqual(["1000-mi_captura.png"]);
  const [image] = await store.readAll(DATE);
  expect(image).toMatchObject({ name: "mi_captura.png", type: "image/png" });
  expect([...image.data]).toEqual([1, 2]);
  await store.clear(DATE);
  expect(await store.list(DATE)).toEqual([]);
});

it.each(["../../.env", "..\\..\\.env", ".oculto", ""])("no permite salir de la carpeta con «%s»", async (name) => {
  await expect(store.read(DATE, name)).rejects.toThrow("inválido");
  await expect(store.remove(DATE, name)).rejects.toThrow("inválido");
});

it("rechaza una fecha que no lo es", async () => {
  await expect(store.list("../..")).rejects.toThrow("Fecha inválida");
});
