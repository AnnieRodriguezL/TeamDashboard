import { validationError } from "../domain/errors";
import type { TeamChat } from "../ports/chat";

export class SendNotification {
  constructor(private readonly chat: TeamChat) {}

  async execute(text: string): Promise<void> {
    if (!text.trim()) throw validationError("El mensaje está vacío");
    await this.chat.send(text);
  }
}
