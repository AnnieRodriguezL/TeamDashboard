import type { ReactNode } from "react";
import { cx } from "../../lib/cx";

const TONES = {
  neutral: "bg-soft text-muted",
  brand: "bg-brand-soft text-brand-strong",
  success: "bg-leaf-soft text-leaf-strong",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  story: "bg-story-soft text-story",
} as const;

export type BadgeTone = keyof typeof TONES;

export const Badge = ({ tone = "neutral", children }: { tone?: BadgeTone; children: ReactNode }) => (
  <span className={cx("inline-block rounded-full px-3 py-1 text-[13px] font-medium whitespace-nowrap", TONES[tone])}>{children}</span>
);
