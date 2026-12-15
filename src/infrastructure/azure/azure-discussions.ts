import { z } from "zod";
import type { ImageFile, UploadedImage } from "../../core/domain/evidence";
import type { Discussions } from "../../core/ports/discussions";
import type { AzureClient } from "./azure-client";
import { attachment } from "./schemas";

export class AzureDiscussions implements Discussions {
  constructor(private readonly client: AzureClient) {}

  async upload({ name, data }: ImageFile): Promise<UploadedImage> {
    const { url } = await this.client.request({
      method: "POST",
      url: `${this.client.projectUrl}/_apis/wit/attachments`,
      params: { fileName: name },
      headers: { "Content-Type": "application/octet-stream" },
      data: Buffer.from(data),
    }, attachment);
    return { name, url };
  }

  async comment(workItemId: number, html: string): Promise<void> {
    await this.client.request({
      method: "POST",
      url: `${this.client.projectUrl}/_apis/wit/workItems/${workItemId}/comments`,
      params: { "api-version": this.client.config.commentsApiVersion },
      data: { text: html },
    }, z.unknown());
  }
}
