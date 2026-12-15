import type { ReactNode } from "react";
import { cx } from "../../lib/cx";

const TONES = {
  danger: "bg-danger-soft text-danger",
  warning: "bg-warning-soft text-warning",
} as const;

/** Aviso dentro de la página. Para el resultado de una acción, usa showOutcome. */
export const Alert = ({ tone = "danger", children }: { tone?: keyof typeof TONES; children: ReactNode }) => (
  <div role="alert" className={cx("rounded-panel px-4.5 py-3", TONES[tone])}>{children}</div>
);
