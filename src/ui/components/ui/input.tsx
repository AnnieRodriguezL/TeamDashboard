import type { ComponentProps } from "react";
import { cx } from "../../lib/cx";
import { Icon } from "../icon";

const CONTROL = cx(
  "w-full rounded-control border border-line bg-soft px-3.5 py-2.5 text-[15px] text-ellipsis text-ink outline-none transition-colors",
  "placeholder:text-muted focus:border-brand focus:bg-surface focus:ring-4 focus:ring-brand-soft disabled:opacity-60",
);

/** `raised`: sobre el fondo gris de la página, en vez de dentro de una tarjeta. */
const RAISED = "rounded-control border border-line bg-surface px-4 py-2.5 outline-none focus:border-brand";

const TEXTAREA_HEIGHTS = { md: "min-h-40", lg: "min-h-56" } as const;

export const Input = ({ raised = false, ...props }: Omit<ComponentProps<"input">, "className"> & { raised?: boolean }) => (
  <input {...props} className={raised ? RAISED : CONTROL} />
);

export const SearchInput = (props: Omit<ComponentProps<"input">, "className" | "type">) => (
  <div className="relative w-full sm:w-72">
    <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"><Icon name="search" size="sm" /></span>
    <input {...props} type="search" className={cx(CONTROL, "pl-10 text-sm")} />
  </div>
);

export const Select = (props: Omit<ComponentProps<"select">, "className">) => <select {...props} className={CONTROL} />;

type TextareaProps = Omit<ComponentProps<"textarea">, "className"> & { height?: keyof typeof TEXTAREA_HEIGHTS };

export const Textarea = ({ height = "md", ...props }: TextareaProps) => (
  <textarea {...props} className={cx(CONTROL, "resize-y leading-relaxed", TEXTAREA_HEIGHTS[height])} />
);

export const Checkbox = (props: Omit<ComponentProps<"input">, "className" | "type">) => (
  <input {...props} type="checkbox" className="size-4.5 shrink-0 cursor-pointer accent-brand disabled:cursor-not-allowed" />
);
