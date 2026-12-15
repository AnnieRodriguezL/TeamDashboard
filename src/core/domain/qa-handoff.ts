import { includesLabel, sameAccount, sameLabel } from "./text";
import type { Person, ProcessPolicy, WorkItem, WorkItemChanges } from "./work-item";

/**
 * Paso a QA de un bug o HU. Cada regla decide una parte y no conoce a las demás:
 * para agregar un comportamiento se escribe otra regla y se suma a RULES.
 */
export type QaContext = {
  policy: ProcessPolicy;
  /** Persona elegida en la app para las HUs. */
  storyAssignee?: Person;
};

type Decision = { changes?: WorkItemChanges; message?: string; warning?: string };
type QaRule = (item: WorkItem, context: QaContext) => Decision;

export type QaPlan = { changes: WorkItemChanges; messages: string[]; warnings: string[] };

const NOBODY = "nadie";
const nameOf = (person: Person | null) => person?.name || person?.email || NOBODY;
const isAssignedTo = (item: WorkItem, person: Person) => sameAccount(item.assignedTo?.email ?? "", person.email);

const deliver: QaRule = (item, { policy }) => {
  const { delivered } = policy.states;
  if (sameLabel(item.state, delivered)) return {};
  return { changes: { state: delivered }, message: `estado "${item.state}" → "${delivered}"` };
};

const replaceTags: QaRule = (item, { policy }) => {
  const removed = item.tags.filter((tag) => includesLabel(policy.devTags, tag));
  const kept = item.tags.filter((tag) => !includesLabel(policy.devTags, tag));
  const missing = !includesLabel(kept, policy.qaTag);
  if (!removed.length && !missing) return {};
  const message = [
    removed.length && `quitadas ${removed.join(", ")}`,
    missing && `agregada ${policy.qaTag}`,
  ].filter(Boolean).join("; ");
  return { changes: { tags: missing ? [...kept, policy.qaTag] : kept }, message: `etiquetas: ${message}` };
};

const assignBugToQa: QaRule = (item, { policy }) => {
  if (!sameLabel(item.type, policy.types.bug)) return {};
  if (!item.qaAssignee) return { warning: `el bug no tiene "QA Asignado": no se cambió la persona asignada` };
  if (isAssignedTo(item, item.qaAssignee)) return {};
  return {
    changes: { assignee: item.qaAssignee.email },
    message: `asignado ${nameOf(item.assignedTo)} → ${nameOf(item.qaAssignee)} (QA Asignado)`,
  };
};

const moveStoryToQaStage: QaRule = (item, { policy }) => {
  if (!sameLabel(item.type, policy.types.story) || sameLabel(item.stage, policy.qaStage)) return {};
  return { changes: { stage: policy.qaStage }, message: `etapa "${item.stage || "sin etapa"}" → "${policy.qaStage}"` };
};

const assignStory: QaRule = (item, { policy, storyAssignee }) => {
  if (!sameLabel(item.type, policy.types.story) || !storyAssignee || isAssignedTo(item, storyAssignee)) return {};
  return {
    changes: { assignee: storyAssignee.email },
    message: `asignada ${nameOf(item.assignedTo)} → ${nameOf(storyAssignee)}`,
  };
};

const RULES: readonly QaRule[] = [deliver, replaceTags, assignBugToQa, moveStoryToQaStage, assignStory];

const present = (value?: string): value is string => !!value;

export function planQaHandoff(item: WorkItem, context: QaContext): QaPlan {
  const decisions = RULES.map((rule) => rule(item, context));
  return {
    changes: Object.assign({}, ...decisions.map((decision) => decision.changes)) as WorkItemChanges,
    messages: decisions.map((decision) => decision.message).filter(present),
    warnings: decisions.map((decision) => decision.warning).filter(present),
  };
}

export const remainingDevTags = (tags: readonly string[], policy: ProcessPolicy): string[] =>
  tags.filter((tag) => includesLabel(policy.devTags, tag));
