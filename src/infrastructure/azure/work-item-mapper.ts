import type { Person, ProcessPolicy, WorkItem, WorkItemChanges, WorkItemSummary, WorkItemUrl } from "../../core/domain/work-item";
import type { TaskDraft } from "../../core/ports/work-items";
import { FIELD, RELATION, type CustomFields } from "./fields";
import { identity, type RawWorkItem } from "./schemas";

/** Traducción entre los campos de Azure y el modelo del dominio. */

const TAG_SEPARATOR = ";";

const text = (value: unknown): string => (typeof value === "string" ? value : "");
const number = (value: unknown): number | null => (typeof value === "number" ? value : null);
const splitTags = (value: unknown) => text(value).split(TAG_SEPARATOR).map((tag) => tag.trim()).filter(Boolean);

function person(value: unknown): Person | null {
  const { data } = identity.safeParse(value);
  return data?.uniqueName ? { name: data.displayName, email: data.uniqueName } : null;
}

export const toSummary = ({ id, fields }: RawWorkItem, urlOf: WorkItemUrl): WorkItemSummary => ({
  id,
  url: urlOf(id),
  type: text(fields[FIELD.type]),
  title: text(fields[FIELD.title]),
  state: text(fields[FIELD.state]),
  changedDate: text(fields[FIELD.changedDate]),
  areaPath: text(fields[FIELD.areaPath]),
  assignedTo: person(fields[FIELD.assignedTo]),
  completedWork: number(fields[FIELD.completedWork]),
});

export const toWorkItem = (raw: RawWorkItem, urlOf: WorkItemUrl, custom: CustomFields): WorkItem => ({
  ...toSummary(raw, urlOf),
  description: text(raw.fields[FIELD.description]),
  tags: splitTags(raw.fields[FIELD.tags]),
  stage: text(raw.fields[custom.stage]),
  qaAssignee: person(raw.fields[custom.qaAssignee]),
  originalEstimate: number(raw.fields[FIELD.originalEstimate]),
});

export type PatchOperation = { op: "add" | "replace"; path: string; value: unknown };

const setField = (name: string, value: unknown): PatchOperation => ({ op: "add", path: `/fields/${name}`, value });
const addRelation = (value: unknown): PatchOperation => ({ op: "add", path: "/relations/-", value });

export function toPatch({ tags, ...changes }: WorkItemChanges, custom: CustomFields): PatchOperation[] {
  const values: [string, string | number | undefined][] = [
    [FIELD.state, changes.state],
    [FIELD.description, changes.description],
    [FIELD.assignedTo, changes.assignee],
    [custom.stage, changes.stage],
    [FIELD.originalEstimate, changes.originalEstimate],
    [FIELD.completedWork, changes.completedWork],
  ];
  const operations = values.filter(([, value]) => value !== undefined).map(([name, value]) => setField(name, value));
  // Con "add" Azure puede combinar las etiquetas con las que ya había; "replace" fija la lista exacta.
  if (tags) operations.push({ op: "replace", path: `/fields/${FIELD.tags}`, value: tags.join(`${TAG_SEPARATOR} `) });
  return operations;
}

type TaskDefaults = Pick<ProcessPolicy, "taskActivity" | "taskSubActivity">;

/** Tarea nueva con todos los campos que el proceso exige. */
export function toCreationPatch(
  draft: TaskDraft,
  defaults: TaskDefaults,
  custom: CustomFields,
  relationUrl: (id: number) => string,
): PatchOperation[] {
  const operations = [
    setField(FIELD.title, draft.title),
    setField(FIELD.description, draft.description),
    setField(FIELD.iterationPath, draft.iterationPath),
    setField(FIELD.areaPath, draft.areaPath),
    setField(FIELD.assignedTo, draft.assignee),
    setField(FIELD.originalEstimate, draft.hours),
    setField(FIELD.completedWork, draft.hours),
    setField(FIELD.startDate, draft.start),
    setField(FIELD.targetDate, draft.end),
    setField(custom.deliveredDate, draft.end),
    setField(FIELD.activity, defaults.taskActivity),
    setField(custom.subActivity, defaults.taskSubActivity),
    addRelation({ rel: RELATION.parent, url: relationUrl(draft.parentId) }),
  ];
  if (draft.pullRequestArtifact)
    operations.push(addRelation({
      rel: RELATION.artifact, url: draft.pullRequestArtifact, attributes: { name: RELATION.pullRequestName },
    }));
  return operations;
}
