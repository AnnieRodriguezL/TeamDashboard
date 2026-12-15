import axios, { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { describe, expect, it } from "vitest";
import { errorMessage } from "../../src/core/domain/errors";
import { AzureClient } from "../../src/infrastructure/azure/azure-client";
import { AzureWorkItems } from "../../src/infrastructure/azure/azure-work-items";
import { WorkItemQueries } from "../../src/infrastructure/azure/work-item-queries";
import { loadConfig } from "../../src/infrastructure/config/config";

const TOKEN = "token-secreto";
const { azure, policy } = loadConfig({ AZDO_ORG: "Org", AZDO_PROJECT: "Mi Proyecto", AZDO_PAT: TOKEN, AZDO_TEAM: "Equipo" });

/** AzureWorkItems sobre un axios que responde siempre lo mismo y guarda lo pedido. */
function withResponse(status: number, data: unknown) {
  const requests: InternalAxiosRequestConfig[] = [];
  const http = axios.create({
    adapter: async (config) => {
      requests.push(config);
      const response: AxiosResponse = { status, data, config, headers: {}, statusText: "" };
      if (status >= 400) throw new AxiosError("falló", undefined, config, undefined, response);
      return response;
    },
  });
  const client = new AzureClient(http, azure);
  return { requests, workItems: new AzureWorkItems(client, new WorkItemQueries(client), policy) };
}

const failureOf = (status: number, data: unknown) => withResponse(status, data).workItems.get(1).then(() => "", errorMessage);

describe("adaptador de Azure DevOps", () => {
  it("reemplaza las etiquetas en lugar de agregarlas", async () => {
    const { requests, workItems } = withResponse(200, { id: 5, fields: { "System.Tags": "En QA; FIC" } });
    const updated = await workItems.update(5, { state: "3. Entregado", tags: ["FIC", "En QA"] });
    expect(JSON.parse(requests[0].data)).toEqual([
      { op: "add", path: "/fields/System.State", value: "3. Entregado" },
      { op: "replace", path: "/fields/System.Tags", value: "FIC; En QA" },
    ]);
    expect(requests[0].headers["Content-Type"]).toBe("application/json-patch+json");
    expect(updated.tags).toEqual(["En QA", "FIC"]);
  });

  it("explica un token inválido", async () => {
    expect(await failureOf(401, "")).toContain("AZDO_PAT");
    expect(await failureOf(200, "<!DOCTYPE html><html>")).toContain("AZDO_PAT");
  });

  it("explica que el equipo ya no existe", async () =>
    expect(await failureOf(404, { typeKey: "TeamNotFoundException" })).toContain('AZDO_TEAM="Equipo"'));

  it("rechaza datos con otro formato", async () => expect(await failureOf(200, { id: "x" })).toContain("formato inesperado"));

  it("nunca muestra el token en los errores", async () => expect(await failureOf(500, "falla interna")).not.toContain(TOKEN));
});

it("la falta de un dato personal se informa al usarlo", () => {
  const config = loadConfig({});
  expect(() => config.azure.account()).toThrow("AZDO_ORG");
});
