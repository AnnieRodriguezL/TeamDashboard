import { describe, expect, it } from "vitest";
import { PublishEvidence } from "../../src/core/application/publish-evidence";
import { RegisterDay } from "../../src/core/application/register-day";
import type { ImageFile } from "../../src/core/domain/evidence";
import type { TimeReport } from "../../src/core/domain/time-report";
import type { EvidenceStore } from "../../src/core/ports/evidence-store";
import type { TimeReporting } from "../../src/core/ports/time-reporting";
import { FakeAzure } from "../support/fake-azure";
import { config, timeReport, urlOf, workItem } from "../support/fixtures";
import { servicesOn } from "../support/services";

const DAILY_TITLE = "Actividades_14_Diciembre_Ana_Diaz";

class FakeTimeReporting implements TimeReporting {
  readonly registered: TimeReport[] = [];
  constructor(private readonly accepts = true) {}
  async getDay(): Promise<never> {
    throw new Error("no se usa");
  }
  async validate({ evidenceUrl }: TimeReport) {
    return { accepted: this.accepts && !!evidenceUrl, problems: this.accepts ? [] : ["día bloqueado"] };
  }
  async register(report: TimeReport) {
    if (this.accepts) this.registered.push(report);
    return { saved: this.accepts, problems: this.accepts ? [] : ["día bloqueado"] };
  }
}

class FakeEvidenceStore implements EvidenceStore {
  constructor(public files: ImageFile[] = []) {}
  async list() { return []; }
  async add() {}
  async read(): Promise<never> { throw new Error("no se usa"); }
  async readAll() { return this.files; }
  async remove() {}
  async clear() { this.files = []; }
}

const image = (): ImageFile => ({ name: "a.png", type: "image/png", data: new Uint8Array([1]) });

function setup({ azure = new FakeAzure(), reporting = new FakeTimeReporting(), images = [] as ImageFile[] } = {}) {
  const store = new FakeEvidenceStore(images);
  const publisher = new PublishEvidence(azure, urlOf, config.evidence.maxFileMb);
  return { azure, reporting, store, registerDay: new RegisterDay(reporting, servicesOn(azure).dailyTasks, store, publisher, config.ripor) };
}

describe("registrar el día", () => {
  it("reemplaza la descripción de la tarea diaria y la cierra", async () => {
    const azure = new FakeAzure(workItem({ id: 20, title: DAILY_TITLE, description: "<div>viejo</div>" }));
    const { daily } = await setup({ azure }).registerDay.execute(timeReport());
    expect(daily).toMatchObject({ kind: "published", id: 20, created: false, closed: true });
    const { state, description } = await azure.get(20);
    expect(state).toBe("4. Cerrado");
    expect(description).toContain("Daily técnico de frontend");
    expect(description).not.toContain("viejo");
  });

  it("crea la tarea diaria si no existe", async () => {
    const { azure, registerDay } = setup();
    const { daily } = await registerDay.execute(timeReport());
    expect(daily).toMatchObject({ kind: "published", created: true });
    expect(azure.drafts[0].title).toBe(DAILY_TITLE);
  });

  it("no toca una tarea agrupada hecha a mano ni crea otra", async () => {
    const azure = new FakeAzure(workItem({ id: 30, title: "Actividades_14_15_Diciembre_Ana_Diaz" }));
    const { daily } = await setup({ azure }).registerDay.execute(timeReport());
    expect(daily).toEqual({ kind: "grouped", id: 30 });
    expect([azure.updates, azure.drafts]).toEqual([[], []]);
  });

  it("no toca Azure si RIPOR rechaza el registro", async () => {
    const { azure, registerDay } = setup({ reporting: new FakeTimeReporting(false) });
    expect(await registerDay.execute(timeReport())).toMatchObject({ saved: false, problems: ["día bloqueado"] });
    expect([azure.updates, azure.drafts]).toEqual([[], []]);
  });

  it("no llega a RIPOR si el reporte está incompleto", async () => {
    const { reporting, registerDay } = setup();
    await expect(registerDay.execute(timeReport({ description: "corta" }))).rejects.toThrow("descripción");
    expect(reporting.registered).toEqual([]);
  });

  it("sin enlace de evidencia crea una sola tarea diaria y la usa como evidencia", async () => {
    const { azure, reporting, registerDay } = setup();
    const { daily } = await registerDay.execute(timeReport({ evidenceUrl: "" }));
    expect(daily).toMatchObject({ kind: "published", created: true, closed: true });
    expect(azure.drafts).toHaveLength(1);
    expect(reporting.registered[0].evidenceUrl).toBe(daily?.kind === "published" && daily.url);
  });

  it("sin enlace de evidencia usa la tarea agrupada del día, sin tocarla", async () => {
    const azure = new FakeAzure(workItem({ id: 30, url: urlOf(30), title: "Actividades_14_15_Diciembre_Ana_Diaz" }));
    const { reporting, registerDay } = setup({ azure });
    await registerDay.execute(timeReport({ evidenceUrl: "" }));
    expect(reporting.registered[0].evidenceUrl).toBe(urlOf(30));
    expect([azure.updates, azure.drafts]).toEqual([[], []]);
  });

  it("sin enlace de evidencia no crea nada al validar ni si RIPOR rechaza", async () => {
    const accepted = setup();
    expect(await accepted.registerDay.validate(timeReport({ evidenceUrl: "" }))).toMatchObject({ accepted: true });
    const rejected = setup({ reporting: new FakeTimeReporting(false) });
    expect(await rejected.registerDay.execute(timeReport({ evidenceUrl: "" }))).toMatchObject({ saved: false, problems: ["día bloqueado"] });
    expect([accepted.azure.drafts, rejected.azure.drafts]).toEqual([[], []]);
  });

  it("publica las imágenes del día y después las borra", async () => {
    const { azure, store, registerDay } = setup({ images: [image()] });
    expect((await registerDay.execute(timeReport())).evidenceCount).toBe(1);
    expect(azure.comments[0].html).toContain("Evidencias de prueba · 14/12/2026");
    expect(store.files).toEqual([]);
  });

  it("conserva las imágenes si no se pudieron publicar, sin perder el registro", async () => {
    const azure = new FakeAzure();
    azure.failComments = true;
    const { store, registerDay } = setup({ azure, images: [image()] });
    const registration = await registerDay.execute(timeReport());
    expect(registration.saved).toBe(true);
    expect(registration.warnings.join()).toContain("sin permiso");
    expect(store.files).toHaveLength(1);
  });
});
