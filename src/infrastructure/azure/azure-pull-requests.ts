import type { PullRequest } from "../../core/domain/pull-request";
import type { PullRequestReader } from "../../core/ports/pull-requests";
import type { AzureClient } from "./azure-client";
import { pullRequestWorkItems, rawPullRequest } from "./schemas";

export class AzurePullRequests implements PullRequestReader {
  constructor(private readonly client: AzureClient) {}

  async get(id: number): Promise<PullRequest> {
    const git = `${this.client.projectUrl}/_apis/git`;
    const { repository, ...pr } = await this.client.request({ url: `${git}/pullrequests/${id}` }, rawPullRequest);
    const links = await this.client.request(
      { url: `${git}/repositories/${repository.id}/pullRequests/${pr.pullRequestId}/workitems` },
      pullRequestWorkItems,
    );
    return {
      id: pr.pullRequestId,
      title: pr.title,
      url: `${this.client.projectUrl}/_git/${encodeURIComponent(repository.name)}/pullrequest/${pr.pullRequestId}`,
      description: pr.description ?? "",
      artifactUrl: `vstfs:///Git/PullRequestId/${repository.project.id}%2F${repository.id}%2F${pr.pullRequestId}`,
      workItemIds: links.value.map((link) => link.id),
    };
  }
}
