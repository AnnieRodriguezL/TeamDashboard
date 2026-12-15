"use client";

import { useState, type ReactNode } from "react";
import { dateIn } from "../core/domain/calendar-date";
import { Alert } from "./components/ui/alert";
import { ConfigProvider, useConfig, type UiConfig } from "./config";
import { ActivitiesTab } from "./features/activities/activities-tab";
import { DocsTab } from "./features/docs/docs-tab";
import { HomeTab, type Shortcut } from "./features/home/home-tab";
import { NotifyTab } from "./features/notify/notify-tab";
import { ReportTab } from "./features/report/report-tab";
import { BugTaskTab } from "./features/tasks/bug-task-tab";
import { PullRequestTaskTab } from "./features/tasks/pull-request-task-tab";
import { useDay } from "./hooks/use-day";
import { useStoredState } from "./hooks/use-stored-state";
import { useTeam } from "./hooks/use-team";
import { Sidebar, type NavItem } from "./layout/sidebar";
import { Topbar } from "./layout/topbar";
import { longDate } from "./lib/format";

const TAB_KEY = "riport-tab";
/** Funciones de la app, en el orden del menú. Inicio muestra un acceso a cada una. */
const FEATURES = [
  { id: "actividades", label: "Actividades", icon: "list", description: "Tus reuniones, bugs y HUs del día. Cambia su estado o a quién están asignados." },
  { id: "notificar", label: "Notificar estado de bugs", icon: "bell", description: "Avisa al equipo en Google Chat y pasa los bugs o HUs a QA." },
  { id: "tarea", label: "Tarea de bug en Azure DevOps", icon: "bug", description: "Documenta la solución de un bug a partir de su PR." },
  { id: "pr-tarea", label: "Tarea para PR sin work items", icon: "pr", description: "Crea la tarea de un PR que no tiene bug ni HU." },
  { id: "riport", label: "Registrar horas en Riport", icon: "clock", description: "Revisa el resumen del día y registra tus horas." },
  { id: "docs", label: "Documentación", icon: "book", description: "Qué hace la app y guía para desarrolladores." },
] as const satisfies readonly Shortcut[];
const TABS = [{ id: "inicio", label: "Inicio", icon: "home" }, ...FEATURES] as const satisfies readonly NavItem[];
type Tab = (typeof TABS)[number];

export const AppShell = ({ config }: { config: UiConfig }) => (
  <ConfigProvider value={config}><Workspace /></ConfigProvider>
);

/** Menú, fecha y pestaña activa. */
function Workspace() {
  const { locale, timeZone } = useConfig();
  const [date, setDate] = useState(() => dateIn(new Date(), timeZone));
  const [tabId, setTabId] = useStoredState(TAB_KEY, TABS[0].id);
  const dayState = useDay(date);
  const { team, me, error: teamError } = useTeam();
  const { day, meetings, calendar, loading, error, reload } = dayState;
  const current = TABS.find((tab) => tab.id === tabId) ?? TABS[0];
  const taskProps = { day, date, onDateChange: setDate };

  // Las pestañas siguen montadas al cambiar entre ellas: así no se pierde lo escrito en sus formularios.
  const panels: Record<Tab["id"], ReactNode> = {
    inicio: <HomeTab user={me} dayState={dayState} shortcuts={FEATURES} onOpen={setTabId} />,
    actividades: (
      <ActivitiesTab dayState={dayState} date={date} team={team} teamError={teamError}
        active={current.id === "actividades"} onNotify={() => setTabId("notificar")} />
    ),
    notificar: <NotifyTab dayState={dayState} team={team} />,
    tarea: <BugTaskTab {...taskProps} />,
    "pr-tarea": <PullRequestTaskTab {...taskProps} />,
    riport: <ReportTab dayState={dayState} date={date} active={current.id === "riport"} />,
    docs: current.id === "docs" && <DocsTab />,
  };

  const subtitle = [longDate(date, locale), day?.sprint?.name].filter(Boolean).join(" · ");

  return (
    <div className="grid min-h-screen grid-cols-[minmax(0,1fr)] content-start lg:grid-cols-[264px_minmax(0,1fr)] lg:items-start">
      <Sidebar items={TABS} currentId={current.id} user={me} dayState={dayState} onSelect={setTabId}
        counts={{ actividades: meetings.length + (day?.activities.length ?? 0) }} />
      <main className="mx-auto flex w-full max-w-400 min-w-0 flex-col gap-5 p-4 pb-12 lg:px-8 lg:pt-6">
        <Topbar title={current.label} subtitle={subtitle} date={date} loading={loading}
          onDateChange={setDate} onReload={() => void reload()} />
        {error && <Alert>{error}</Alert>}
        {day?.errors.map((message) => <Alert key={message}>{message}</Alert>)}
        {calendar.error && <Alert>Google Calendar: {calendar.error}</Alert>}
        {TABS.map(({ id }) => <div key={id} hidden={id !== current.id}>{panels[id]}</div>)}
      </main>
    </div>
  );
}
