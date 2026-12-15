import { includesLabel, sameLabel } from "./text";

/** Persona con su cuenta (email) de Azure. */
export type Person = { name: string; email: string };

export type WorkItemSummary = {
  id: number;
  url: string;
  type: string;
  title: string;
  state: string;
  changedDate: string;
  areaPath: string;
  assignedTo: Person | null;
  completedWork: number | null;
};

export type WorkItem = WorkItemSummary & {
  /** Descripción en HTML, tal como está en Azure. */
  description: string;
  tags: string[];
  /** "Etapa de la HU" */
  stage: string;
  qaAssignee: Person | null;
  originalEstimate: number | null;
};

/** Cambios sobre un work item: solo se escriben los campos presentes. */
export type WorkItemChanges = {
  state?: string;
  description?: string;
  /** Cuenta de la persona asignada. */
  assignee?: string;
  tags?: string[];
  stage?: string;
  originalEstimate?: number;
  completedWork?: number;
};

export const hasChanges = (changes: WorkItemChanges): boolean => Object.keys(changes).length > 0;

/** Dirección de un work item en la web de Azure. */
export type WorkItemUrl = (id: number) => string;

export type ProcessTypes = { bug: string; story: string; task: string };
export type ProcessStates = { planning: string; inProgress: string; delivered: string; closed: string; removed: string };

/** Vocabulario del proceso de Azure DevOps. Los valores vienen de la configuración. */
export type ProcessPolicy = {
  types: ProcessTypes;
  states: ProcessStates;
  activityTypes: string[];
  activityStates: string[];
  taskFinalState: string;
  taskActivity: string;
  taskSubActivity: string;
  devTags: string[];
  qaTag: string;
  qaStage: string;
};

/** Estados que se pueden elegir a mano ("Removido" no se ofrece). */
export const selectableStates = ({ planning, inProgress, delivered, closed }: ProcessStates): string[] => [
  planning, inProgress, delivered, closed,
];

/** Bugs y HUs que se muestran: los de los estados configurados y siempre los que están en planeación. */
export const isVisibleActivity = (item: WorkItemSummary, policy: ProcessPolicy): boolean =>
  includesLabel(policy.activityTypes, item.type) &&
  (includesLabel(policy.activityStates, item.state) || sameLabel(policy.states.planning, item.state));
