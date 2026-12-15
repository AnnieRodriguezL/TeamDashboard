import { useState } from "react";
import type { Activity } from "../../../core/application/get-day";
import { errorMessage } from "../../../core/domain/errors";
import { sameAccount } from "../../../core/domain/text";
import type { Person } from "../../../core/domain/work-item";
import { assignWorkItem, changeState } from "../../api/work-items";
import { confirmAction, showOutcome } from "../../lib/alerts";

type Saving = { id: number; field: "state" | "assignee" } | null;

/** Cambios de estado y de persona: confirma, guarda y vuelve a pedir la lista a Azure. */
export function useActivityChanges(reload: () => Promise<void>) {
  const [saving, setSaving] = useState<Saving>(null);

  async function save(target: NonNullable<Saving>, action: () => Promise<string>, failure: string) {
    setSaving(target);
    try {
      const message = await action();
      await reload();
      void showOutcome({ done: [message] });
    } catch (error) {
      void showOutcome({ problems: [`${failure}: ${errorMessage(error)}`] });
    } finally {
      setSaving(null);
    }
  }

  async function updateState({ id, title, state }: Activity, next: string) {
    const confirmed = await confirmAction({
      title: `¿Cambiar el estado de #${id}?`, lines: [title, `"${state}" → "${next}"`], confirmText: "Sí, cambiar",
    });
    if (!confirmed) return;
    await save({ id, field: "state" }, async () => `#${id} pasado a "${await changeState(id, next)}" en Azure.`,
      `No se pudo cambiar el estado de #${id}`);
  }

  async function updateAssignee({ id, title, assignedTo }: Activity, person: Person) {
    if (assignedTo && sameAccount(assignedTo.email, person.email)) return;
    const confirmed = await confirmAction({
      title: `¿Asignar #${id} a ${person.name}?`,
      lines: [title, `Asignado ahora: ${assignedTo?.name || "nadie"} → ${person.name}.`, "Si no eres tú, dejará de salir en tu lista."],
      confirmText: "Sí, reasignar",
    });
    if (!confirmed) return;
    await save({ id, field: "assignee" }, async () => `#${id} asignado a ${await assignWorkItem(id, person.email)} en Azure.`,
      `No se pudo reasignar #${id}`);
  }

  return { saving, updateState, updateAssignee };
}
