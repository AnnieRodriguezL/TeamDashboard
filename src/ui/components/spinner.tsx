import { cx } from "../lib/cx";
import { Card } from "./ui/card";

const SIZES = { sm: "size-3.5 border-2", lg: "size-10 border-3 text-brand" } as const;

export const Spinner = ({ size = "sm" }: { size?: keyof typeof SIZES }) => (
  <span role="status" aria-label="Cargando"
    className={cx("inline-block animate-spin rounded-full border-current/25 border-t-current align-[-2px] motion-reduce:[animation-duration:2s]",
      SIZES[size])} />
);

export const LoadingCard = ({ text }: { text: string }) => (
  <Card>
    <div className="flex min-h-52 flex-col items-center justify-center gap-4">
      <Spinner size="lg" />
      <p className="text-muted">{text}</p>
    </div>
  </Card>
);

/** Contenido de un botón: cambia mientras la acción está en curso. */
export const BusyLabel = ({ busy, busyText, children }: { busy: boolean; busyText: string; children: string }) =>
  busy ? <><Spinner /> {busyText}</> : children;
