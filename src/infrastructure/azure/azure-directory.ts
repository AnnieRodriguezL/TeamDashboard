import type { Person } from "../../core/domain/work-item";
import type { TeamDirectory } from "../../core/ports/work-items";
import type { AzureClient } from "./azure-client";
import { connectionData, teamMembers } from "./schemas";

export class AzureDirectory implements TeamDirectory {
  private user?: Person;

  constructor(private readonly client: AzureClient, private readonly locale: string) {}

  /** Dueño del token. No cambia mientras la app está abierta. */
  async currentUser(): Promise<Person> {
    if (!this.user) {
      const { authenticatedUser: user } = await this.client.request({
        url: `${this.client.organizationUrl}/_apis/connectionData`,
        params: { "api-version": undefined }, // este recurso solo existe en versión preliminar
      }, connectionData);
      this.user = { name: user.providerDisplayName, email: user.properties?.Account?.$value || user.providerDisplayName };
    }
    return this.user;
  }

  async listMembers(): Promise<Person[]> {
    const { config, organizationUrl } = this.client;
    const project = encodeURIComponent(config.account().project);
    const url = `${organizationUrl}/_apis/projects/${project}/teams/${encodeURIComponent(config.team())}/members`;
    const members: Person[] = [];
    let pageLength: number;
    let skip = 0;
    do {
      const { value } = await this.client.request({ url, params: { $top: config.teamPageSize, $skip: skip } }, teamMembers);
      for (const { identity } of value)
        if (!identity.isContainer && identity.uniqueName) members.push({ name: identity.displayName, email: identity.uniqueName });
      pageLength = value.length;
      skip += config.teamPageSize;
    } while (pageLength === config.teamPageSize);
    return members.sort((a, b) => a.name.localeCompare(b.name, this.locale));
  }
}
