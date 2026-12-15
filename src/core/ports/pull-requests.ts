import type { PullRequest } from "../domain/pull-request";

export interface PullRequestReader {
  get(id: number): Promise<PullRequest>;
}
