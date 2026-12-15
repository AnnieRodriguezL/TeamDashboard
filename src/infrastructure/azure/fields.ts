/** Campos estándar de la API de Azure DevOps. Los propios del proceso van en config/app.config.json. */
export const FIELD = {
  title: "System.Title",
  state: "System.State",
  type: "System.WorkItemType",
  changedDate: "System.ChangedDate",
  assignedTo: "System.AssignedTo",
  areaPath: "System.AreaPath",
  iterationPath: "System.IterationPath",
  description: "System.Description",
  tags: "System.Tags",
  activity: "Microsoft.VSTS.Common.Activity",
  originalEstimate: "Microsoft.VSTS.Scheduling.OriginalEstimate",
  completedWork: "Microsoft.VSTS.Scheduling.CompletedWork",
  startDate: "Microsoft.VSTS.Scheduling.StartDate",
  targetDate: "Microsoft.VSTS.Scheduling.TargetDate",
} as const;

export const SUMMARY_FIELDS = [
  FIELD.title, FIELD.state, FIELD.type, FIELD.changedDate, FIELD.assignedTo, FIELD.areaPath, FIELD.completedWork,
];

export const RELATION = {
  parent: "System.LinkTypes.Hierarchy-Reverse",
  artifact: "ArtifactLink",
  pullRequestName: "Pull Request",
} as const;

export type CustomFields = { stage: string; qaAssignee: string; subActivity: string; deliveredDate: string };
