import type { AxiosInstance } from "axios";
import { z } from "zod";
import type { TeamChat } from "../../core/ports/chat";
import type { AppConfig } from "../config/config";
import { ExternalService } from "../http/external-service";

/** Mensajes al space del equipo por webhook entrante. */
export class GoogleChat implements TeamChat {
  private readonly service: ExternalService;

  constructor(http: AxiosInstance, private readonly config: AppConfig["google"]) {
    this.service = new ExternalService("Google Chat", http);
  }

  async send(text: string): Promise<void> {
    await this.service.request({ method: "POST", url: this.config.chatWebhookUrl(), data: { text } }, z.unknown());
  }
}
