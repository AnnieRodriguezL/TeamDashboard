import type { ReactNode } from "react";
import { cx } from "../../lib/cx";

const WIDTHS = {
  full: "w-full",
  /** Ocupa el espacio libre de su fila. */
  grow: "min-w-56 flex-1",
  auto: "min-w-56",
  number: "w-32",
} as const;

type FieldProps = { label: ReactNode; width?: keyof typeof WIDTHS; children: ReactNode };

/** Etiqueta con su control. */
export const Field = ({ label, width = "full", children }: FieldProps) => (
  <label className={cx("flex flex-col gap-1.5", WIDTHS[width])}>
    <span className="text-sm text-muted">{label}</span>
    {children}
  </label>
);

/** Igual que Field, para grupos que no son un único control (listas, imágenes, buscadores). */
export const FieldGroup = ({ label, width = "full", children }: FieldProps) => (
  <div className={cx("flex flex-col gap-1.5", WIDTHS[width])}>
    <p className="text-sm text-muted">{label}</p>
    {children}
  </div>
);

const ALIGNMENTS = { end: "items-end", start: "items-start", center: "items-center" } as const;

/** Elementos en fila. `end` alinea los botones con los campos que tienen etiqueta encima. */
export const Row = ({ align = "center", children }: { align?: keyof typeof ALIGNMENTS; children: ReactNode }) => (
  <div className={cx("flex flex-wrap gap-3", ALIGNMENTS[align])}>{children}</div>
);

/** Texto secundario. */
export const Hint = ({ children }: { children: ReactNode }) => <p className="text-sm text-muted">{children}</p>;
