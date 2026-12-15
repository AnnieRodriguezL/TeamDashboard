import { describe, expect, it } from "vitest";
import { CreateBugTask } from "../../src/core/application/create-bug-task";
import { CreatePullRequestTask } from "../../src/core/application/create-pull-request-task";
import type { PullRequest } from "../../src/core/domain/pull-request";
import { FakeAzure, STORY_ID } from "../support/fake-azure";
import { urlOf, workItem } from "../support/fixtures";
import { NOW, servicesOn } from "../support/services";

const request = { title: "Solución", hours: 2, description: "a < b\nc", date: "2026-12-14" };
const pullRequest: PullRequest = {
  id: 7, title: "Arreglo", url: "https://azure.test/pullrequest/7", description: "", artifactUrl: "vstfs:///7", workItemIds: [],
};

function createBugTask(azure: FakeAzure) {
  const { sprintResolver, registrar } = servicesOn(azure);
  return new CreateBugTask(azure, sprintResolver, registrar);
}

describe("tarea de un bug", () => {
  it("la crea bajo el bug, la cierra y anota el bug en la tarea diaria", async () => {
    const azure = new FakeAzure(workItem());
    const task = await createBugTask(azure).execute({ ...request, parentId: 10 });

    expect(azure.drafts[0]).toMatchObject({ parentId: 10, description: "a &lt; b<br>c", start: NOW, end: NOW });
    expect((await azure.get(task.id)).state).toBe("4. Cerrado");
    expect(task.daily?.created).toBe(true);
    const daily = await azure.get(task.daily?.id ?? 0);
    expect(daily).toMatchObject({ title: "Actividades_14_Diciembre_Ana_Diaz", state: "2. En Curso", completedWork: 8.5 });
    expect(daily.description).toContain(`Bug 10</a> - Falla al guardar`);
  });

  it("en otra fecha usa la jornada de ese día", async () => {
    const azure = new FakeAzure(workItem());
    await createBugTask(azure).execute({ ...request, date: "2026-12-11", parentId: 10 });
    expect(azure.drafts[0]).toMatchObject({ start: "2026-12-11T13:00:00.000Z", end: "2026-12-11T22:00:00.000Z" });
  });

  it("conserva la tarea creada si falla la tarea diaria", async () => {
    const azure = new FakeAzure(workItem());
    azure.items.delete(STORY_ID);
    const task = await createBugTask(azure).execute({ ...request, parentId: 10 });
    expect(task.dailyError).toContain("Sprint 53");
  });
});

describe("tarea de un PR sin work items", () => {
  const execute = (azure: FakeAzure, found: PullRequest) => {
    const { sprintResolver, dailyTasks, registrar } = servicesOn(azure);
    return new CreatePullRequestTask({ get: async () => found }, sprintResolver, dailyTasks, registrar)
      .execute({ ...request, pullRequestId: found.id });
  };

  it("cuelga de la HU del sprint y queda enlazada al PR", async () => {
    const azure = new FakeAzure();
    const task = await execute(azure, pullRequest);
    expect(azure.drafts[0]).toMatchObject({ parentId: STORY_ID, pullRequestArtifact: "vstfs:///7" });
    expect((await azure.get(task.daily?.id ?? 0)).description).toContain(`<a href="${pullRequest.url}">PR 7</a>`);
    expect(task.url).toBe(urlOf(task.id));
  });

  it("no crea nada si el PR ya tiene work items", async () => {
    const azure = new FakeAzure();
    await expect(execute(azure, { ...pullRequest, workItemIds: [3] })).rejects.toThrow("#3");
    expect(azure.drafts).toEqual([]);
  });
});
