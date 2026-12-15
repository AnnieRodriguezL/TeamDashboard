import type { MouseEvent, ReactNode } from "react";

type Props = {
  href: string;
  onClick?: (event: MouseEvent) => void;
  children: ReactNode;
};

export const ExternalLink = ({ href, onClick, children }: Props) => (
  <a href={href} className="wrap-anywhere" onClick={onClick} target="_blank" rel="noreferrer">{children}</a>
);
