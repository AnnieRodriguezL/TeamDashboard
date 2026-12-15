import type { HandoffResult } from "../../../core/application/handoff-to-qa";
import { errorMessage } from "../../../core/domain/errors";
import type { Person } from "../../../core/domain/work-item";
import { handoffToQa, sendChatMessage } from "../../api/work-items";
import type { Outcome } from "../../lib/alerts";

type Notification = {
  text: string;
  ids: number[];
  /** Presente = además se pasan a QA en Azure. */
  handoff?: { storyAssignee?: Person };
};

function describe(results: HandoffResult[]): Required<Outcome> {
  return {
    done: results.filter((result) => !result.error)
      .map(({ id, changes }) => `#${id}: ${changes.join(", ") || "ya estaba en QA"}`),
    problems: results.flatMap(({ id, error, warnings }) =>
      (error ? [`No se pudo pasar a QA: ${error}`] : warnings).map((problem) => `#${id}: ${problem}`)),
  };
}

/** Envía el mensaje y después actualiza Azure. Si lo segundo falla, la notificación ya quedó enviada. */
export async function sendNotification({ text, ids, handoff }: Notification): Promise<Outcome> {
  await sendChatMessage(text);
  const sent = "Notificación enviada al space de Google Chat.";
  if (!handoff) return { done: [sent] };
  try {
    const { done, problems } = describe(await handoffToQa(ids, handoff.storyAssignee));
    return { done: [sent, ...done], problems };
  } catch (error) {
    return { done: [sent], problems: [`No se pudo pasar a QA en Azure: ${errorMessage(error)}`] };
  }
}
