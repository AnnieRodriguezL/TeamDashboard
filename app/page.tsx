import { selectableStates } from "@/src/core/domain/work-item";
import { getContainer } from "@/src/infrastructure/container";
import { AppShell } from "@/src/ui/app-shell";
import type { UiConfig } from "@/src/ui/config";

// La configuración se lee al abrir la página, no al compilar.
export const dynamic = "force-dynamic";

/** Entrega a la interfaz solo la configuración que necesita: los secretos se quedan en el servidor. */
export default function Page() {
  const { locale, timeZone, policy, ui, ripor, docs } = getContainer().config;
  const config: UiConfig = {
    locale,
    timeZone,
    bugType: policy.types.bug,
    planningState: policy.states.planning,
    deliveredState: policy.states.delivered,
    selectableStates: selectableStates(policy.states),
    devTags: policy.devTags,
    qaTag: policy.qaTag,
    qaStage: policy.qaStage,
    defaultTaskTitle: ui.defaultTaskTitle,
    notifyActions: ui.notifyActions,
    report: {
      taskName: ripor.taskName,
      minHours: ripor.minHours,
      minDescriptionLength: ripor.minDescriptionLength,
      defaultTransport: ripor.defaultTransport,
      favoriteTransports: ripor.favoriteTransports,
    },
    documents: docs.map(({ id, label }) => ({ id, label })),
  };
  return <AppShell config={config} />;
}
