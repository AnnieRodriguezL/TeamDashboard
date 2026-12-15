import { greeting } from "../../../core/domain/greeting";
import { nextMeeting } from "../../../core/domain/meeting";
import type { Person } from "../../../core/domain/work-item";
import { useKindOf } from "../../components/badges";
import { Spinner } from "../../components/spinner";
import { useConfig } from "../../config";
import type { DayState } from "../../hooks/use-day";
import type { NavItem } from "../../layout/sidebar";
import { longDate, plural, shortTime } from "../../lib/format";
import { ShortcutCard } from "./shortcut-card";

export type Shortcut = NavItem & { description: string };

type Props = { user: Person | null; dayState: DayState; shortcuts: readonly Shortcut[]; onOpen: (id: string) => void };

/** Página de inicio: bienvenida, resumen del día y accesos a cada función. */
export const HomeTab = ({ user, dayState, shortcuts, onOpen }: Props) => (
  <div className="flex flex-col gap-6">
    <section className="flex flex-col gap-2 rounded-card bg-linear-135 from-brand-strong to-brand p-6 text-white lg:p-8">
      <h2 className="text-2xl font-semibold tracking-tight lg:text-3xl">
        {user ? `${greeting(new Date().getHours())}, ${user.name}` : "¡Hola!"}
      </h2>
      <DaySummaryText {...dayState} />
    </section>
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold tracking-tight">¿Qué quieres hacer?</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {shortcuts.map((shortcut) => <ShortcutCard key={shortcut.id} {...shortcut} onOpen={() => onOpen(shortcut.id)} />)}
      </div>
    </section>
  </div>
);

function DaySummaryText({ day, meetings, calendar, loading }: DayState) {
  const { locale } = useConfig();
  const kindOf = useKindOf();
  if (loading) return <p><Spinner /> Consultando tu día…</p>;
  if (!day) return <p>No se pudo consultar tu día.</p>;

  const isToday = day.date === day.today;
  const bugs = day.activities.filter(({ type }) => kindOf(type) === "Bug").length;
  const summary = [
    calendar.connected && plural(meetings.length, "reunión", "reuniones"),
    plural(bugs, "bug", "bugs"),
    plural(day.activities.length - bugs, "HU", "HUs"),
  ].filter(Boolean).join(" · ");
  const next = isToday ? nextMeeting(meetings, new Date()) : undefined;
  return (
    <>
      <p>{isToday ? "Hoy" : `El ${longDate(day.date, locale)}`} tienes: {summary}</p>
      {next && <p>Próxima reunión: <strong className="font-semibold">{shortTime(next.start, locale)}</strong> · {next.title}</p>}
    </>
  );
}
