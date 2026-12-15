import type { Team } from "../../core/application/get-team";
import type { Day } from "../../core/application/get-day";
import type { PullRequestDetails } from "../../core/application/get-pull-request";
import type { HandoffResult } from "../../core/application/handoff-to-qa";
import type { CreatedTask, TaskRequest } from "../../core/application/task-registrar";
import type { Person } from "../../core/domain/work-item";
import { http } from "./http";

export const fetchDay = async (date: string): Promise<Day> => (await http.get<Day>("/day", { params: { date } })).data;

export const fetchTeam = async (): Promise<Team> => (await http.get<Team>("/azure/team")).data;

export const changeState = async (id: number, state: string): Promise<string> =>
  (await http.post<{ state: string }>("/azure/state", { id, state })).data.state;

export const assignWorkItem = async (id: number, assignee: string): Promise<string> =>
  (await http.post<{ assignedTo: string }>("/azure/assign", { id, assignee })).data.assignedTo;

export const sendChatMessage = async (text: string): Promise<void> => {
  await http.post("/chat", { text });
};

export const handoffToQa = async (ids: number[], storyAssignee?: Person): Promise<HandoffResult[]> =>
  (await http.post<{ results: HandoffResult[] }>("/azure/qa", { ids, storyAssignee })).data.results;

export const fetchPullRequest = async (id: number): Promise<PullRequestDetails> =>
  (await http.get<PullRequestDetails>("/azure/pr", { params: { id } })).data;

export const createBugTask = async (request: TaskRequest & { parentId: number }): Promise<CreatedTask> =>
  (await http.post<CreatedTask>("/azure/task", request)).data;

export const createPullRequestTask = async (
  request: TaskRequest & { pullRequestId: number },
): Promise<CreatedTask & { prUrl: string }> =>
  (await http.post<CreatedTask & { prUrl: string }>("/azure/pr-task", request)).data;
