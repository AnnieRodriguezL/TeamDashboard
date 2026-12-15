import { Icon, type IconName } from "../../components/icon";

type Props = { label: string; description: string; icon: IconName; onOpen: () => void };

/** Acceso a una función de la app. */
export const ShortcutCard = ({ label, description, icon, onOpen }: Props) => (
  <button type="button" onClick={onOpen}
    className="flex cursor-pointer items-start gap-4 rounded-card border border-line bg-surface p-5 text-left transition-colors hover:border-brand">
    <span className="grid size-11 shrink-0 place-items-center rounded-control bg-brand-soft text-brand"><Icon name={icon} /></span>
    <span className="flex flex-col gap-1">
      <span className="font-semibold">{label}</span>
      <span className="text-sm text-muted">{description}</span>
    </span>
  </button>
);
