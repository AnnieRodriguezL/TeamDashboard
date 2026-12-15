import type { ComponentProps } from "react";
import { cx } from "../../lib/cx";

const VARIANTS = {
  primary: "border-transparent bg-brand text-white enabled:hover:bg-brand-strong",
  secondary: "border-line bg-surface text-ink enabled:hover:bg-soft",
  /** Sin fondo: acciones de apoyo. */
  ghost: "border-transparent text-brand enabled:hover:bg-brand-soft",
} as const;

const SIZES = {
  md: "px-5 py-2.5",
  sm: "px-3 py-1 text-sm",
} as const;

type Props = Omit<ComponentProps<"button">, "className"> & { variant?: keyof typeof VARIANTS; size?: keyof typeof SIZES };

export const Button = ({ variant = "primary", size = "md", type = "button", ...props }: Props) => (
  <button type={type} {...props}
    className={cx("inline-flex cursor-pointer items-center justify-center gap-2 rounded-control border font-medium whitespace-nowrap transition-colors",
      "disabled:cursor-default disabled:opacity-45", VARIANTS[variant], SIZES[size])} />
);
