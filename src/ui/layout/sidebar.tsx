import type { ReactNode } from "react";
import type { Person } from "../../core/domain/work-item";
import { Icon, type IconName } from "../components/icon";
import type { DayState } from "../hooks/use-day";
import { cx } from "../lib/cx";
import { initials } from "../lib/format";

export type NavItem = { id: string; label: string; icon: IconName };

type Props = {
  items: readonly NavItem[];
  currentId: string;
  /** Cantidad a mostrar junto a una opción, por su id. */
  counts: Record<string, number>;
  user: Person | null;
  dayState: DayState;
  onSelect: (id: string) => void;
};

/** Menú principal: a la izquierda en pantallas anchas, arriba en las angostas. */
export const Sidebar = ({ items, currentId, counts, user, dayState, onSelect }: Props) => (
  <aside className="flex min-w-0 flex-col gap-3 border-line bg-surface p-3 max-lg:border-b lg:sticky lg:top-0 lg:h-screen lg:gap-6 lg:overflow-y-auto lg:border-r lg:px-4 lg:py-6">
    <div className="flex flex-col items-start gap-1 px-2">
      <img src="/mytask.png" alt="myTask" className="h-9 w-auto" />
      <p className="text-[13px] font-medium text-muted">Panel operativo</p>
    </div>
    <nav role="tablist" aria-label="Menú" className="flex gap-1 overflow-x-auto p-0.5 lg:flex-col lg:overflow-x-visible">
      <p className="px-3 pb-1 text-[13px] text-muted max-lg:hidden" aria-hidden>Menú</p>
      {items.map((item) => (
        <NavButton key={item.id} item={item} count={counts[item.id]} active={item.id === currentId} onClick={() => onSelect(item.id)} />
      ))}
    </nav>
    <div className="mt-auto flex flex-col gap-3 max-lg:hidden">
      <CalendarStatus {...dayState} />
      {user && <UserCard user={user} detail={dayState.day?.sprint?.name} />}
    </div>
  </aside>
);

type NavButtonProps = { item: NavItem; count?: number; active: boolean; onClick: () => void };

const NavButton = ({ item, count, active, onClick }: NavButtonProps) => (
  <button type="button" role="tab" aria-selected={active} onClick={onClick}
    className={cx("flex shrink-0 cursor-pointer items-center gap-3 rounded-control px-3 py-2.5 text-left text-[15px] transition-colors",
      "max-lg:whitespace-nowrap", active ? "bg-brand font-semibold text-white" : "hover:bg-soft")}>
    <span className={cx("shrink-0", !active && "text-muted")}><Icon name={item.icon} /></span>
    <span className="flex-1">{item.label}</span>
    {!!count && (
      <span className={cx("rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums", active ? "bg-white/20" : "bg-brand-soft text-brand-strong")}>
        {count}
      </span>
    )}
  </button>
);

const UserCard = ({ user, detail }: { user: Person; detail?: string }) => (
  <div className="flex items-center gap-3 rounded-panel border border-line bg-soft p-3">
    <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-semibold text-brand-strong">
      {initials(user.name)}
    </span>
    <div className="min-w-0 leading-tight">
      <p className="truncate text-sm font-semibold" title={user.name}>{user.name}</p>
      {detail && <p className="text-[13px] text-muted">{detail}</p>}
    </div>
  </div>
);

function CalendarStatus({ day, calendar }: DayState) {
  if (!day) return null;
  if (calendar.connected) return <Status ok>Calendar conectado</Status>;
  if (day.calendarScript) return <Status ok={false}>Calendar sin conexión</Status>;
  return <Status ok={false}><a href="/api/auth/google">Conectar Google Calendar</a></Status>;
}

const Status = ({ ok, children }: { ok: boolean; children: ReactNode }) => (
  <p className="flex items-center gap-2.5 px-3 text-[13px]">
    <span aria-hidden className={cx("size-2 shrink-0 rounded-full ring-4", ok ? "bg-leaf ring-leaf-soft" : "bg-danger ring-danger-soft")} />
    {children}
  </p>
);
