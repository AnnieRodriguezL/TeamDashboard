import type { ReactNode } from "react";
import { cx } from "../../lib/cx";
import { Icon, type IconName } from "../icon";
import { Progress } from "./progress";

const CHIPS = {
  brand: "bg-brand-soft text-brand",
  danger: "bg-danger-soft text-danger",
  success: "bg-leaf-soft text-leaf-strong",
} as const;

type Props = {
  label: string;
  value: ReactNode;
  icon: IconName;
  tone?: keyof typeof CHIPS;
  /** Barra de avance bajo la cifra. */
  progress?: { value: number; max: number };
  children: ReactNode;
};

/** Indicador: una cifra con su nombre y su detalle. */
export const Stat = ({ label, value, icon, tone = "brand", progress, children }: Props) => (
  <div className="flex min-w-0 flex-col justify-between gap-3 rounded-card border border-line bg-surface p-5">
    <div className="flex items-start justify-between gap-2">
      <span className="text-sm font-medium text-muted">{label}</span>
      <span className={cx("grid size-9 shrink-0 place-items-center rounded-control", CHIPS[tone])}><Icon name={icon} size="sm" /></span>
    </div>
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="text-3xl font-semibold tracking-tight">{value}</span>
        <span className="text-[13px] text-muted">{children}</span>
      </div>
      {progress && <Progress label={label} {...progress} />}
    </div>
  </div>
);

export const StatGrid = ({ children }: { children: ReactNode }) => (
  <div className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-4">{children}</div>
);
