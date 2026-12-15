import type { ComponentProps, ReactNode } from "react";
import { cx } from "../../lib/cx";

type TableProps = { head: ReactNode; children: ReactNode };

/** En pantallas angostas cada fila se muestra como una ficha, con sus celdas una debajo de otra. */
export const Table = ({ head, children }: TableProps) => (
  <table className="w-full border-separate border-spacing-0 max-md:block">
    <thead className="max-md:hidden"><tr>{head}</tr></thead>
    <tbody className="max-md:block [&>tr:last-child>td]:border-b-0">{children}</tbody>
  </table>
);

const HEAD_WIDTHS = { auto: "", narrow: "w-12" } as const;

export const HeadCell = ({ width = "auto", children }: { width?: keyof typeof HEAD_WIDTHS; children?: ReactNode }) => (
  <th className={cx("bg-soft p-3.5 text-left text-[13px] font-medium text-muted first:rounded-l-control last:rounded-r-control",
    HEAD_WIDTHS[width])}>{children}</th>
);

const ROW_MODES = { plain: "", selectable: "cursor-pointer", blocked: "cursor-not-allowed opacity-45" } as const;

type RowProps = Omit<ComponentProps<"tr">, "className"> & { mode?: keyof typeof ROW_MODES };

/** En pantallas angostas cada fila se muestra como una ficha, con sus celdas una debajo de otra. */
export const TableRow = ({ mode = "plain", ...props }: RowProps) => (
  <tr {...props} className={cx("transition-colors hover:bg-soft/60 max-md:block max-md:border-b max-md:border-line max-md:py-3", ROW_MODES[mode])} />
);

export const Cell = ({ muted = false, ...props }: Omit<ComponentProps<"td">, "className"> & { muted?: boolean }) => (
  <td {...props} className={cx("border-b border-line p-3.5 align-middle max-md:block max-md:border-b-0 max-md:px-0 max-md:py-1.5", muted && "text-sm text-muted")} />
);
