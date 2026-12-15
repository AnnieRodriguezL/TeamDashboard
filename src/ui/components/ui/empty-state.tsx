import type { ReactNode } from "react";

export const EmptyState = ({ children }: { children: ReactNode }) => (
  <div className="rounded-panel border-[1.5px] border-dashed border-line p-5 text-center text-[15px] text-muted">{children}</div>
);
