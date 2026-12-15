import type { ReactNode } from "react";

/** Tarjeta blanca. El contenido se separa solo: no hacen falta márgenes entre sus hijos. */
export const Card = ({ children }: { children: ReactNode }) => (
  <section className="flex min-w-0 flex-col gap-5 rounded-card border border-line bg-surface p-5 lg:p-6">{children}</section>
);

type HeaderProps = { title: string; subtitle?: ReactNode; action?: ReactNode };

export const CardHeader = ({ title, subtitle, action }: HeaderProps) => (
  <header className="flex items-start justify-between gap-3">
    <div>
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
    </div>
    {action}
  </header>
);

export const SectionTitle = ({ children, detail }: { children: string; detail?: string }) => (
  <h3 className="font-semibold">{children}{detail && <span className="font-normal text-muted"> · {detail}</span>}</h3>
);
