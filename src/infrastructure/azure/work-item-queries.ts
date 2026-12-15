import type { AzureClient } from "./azure-client";
import { SUMMARY_FIELDS } from "./fields";
import { queryResult, rawWorkItems, type RawWorkItem } from "./schemas";

/** Texto entre comillas para WIQL, el lenguaje de consultas de Azure. */
export const quote = (value: string): string => `'${value.replaceAll("'", "''")}'`;

/** Consultas y lectura por lotes, comunes a los repositorios de Azure. */
export class WorkItemQueries {
  constructor(private readonly client: AzureClient) {}

  /** Work items del proyecto que cumplen las condiciones, los más recientes primero. */
  search(conditions: readonly string[]): Promise<number[]> {
    const where = ["[System.TeamProject] = @project", ...conditions].join(" AND ");
    const query = `SELECT [System.Id] FROM WorkItems WHERE ${where} ORDER BY [System.CreatedDate] DESC`;
    return this.run({ method: "POST", url: this.url, data: { query } });
  }

  runSaved(queryId: string): Promise<number[]> {
    return this.run({ url: `${this.url}/${encodeURIComponent(queryId)}` });
  }

  async read(ids: readonly number[]): Promise<RawWorkItem[]> {
    const { batchSize } = this.client.config;
    const items: RawWorkItem[] = [];
    for (let start = 0; start < ids.length; start += batchSize) {
      const { value } = await this.client.request({
        method: "POST",
        url: `${this.client.projectUrl}/_apis/wit/workitemsbatch`,
        data: { ids: ids.slice(start, start + batchSize), fields: SUMMARY_FIELDS },
      }, rawWorkItems);
      items.push(...value);
    }
    return items;
  }

  private get url(): string {
    return `${this.client.projectUrl}/_apis/wit/wiql`;
  }

  private async run(request: { method?: string; url: string; data?: { query: string } }): Promise<number[]> {
    const { workItems, workItemRelations } = await this.client.request(request, queryResult);
    const ids = workItems?.map(({ id }) => id) ?? workItemRelations?.flatMap(({ target }) => (target ? [target.id] : []));
    return [...new Set(ids)];
  }
}
