import type { ReactNode } from "react";
import type { Person } from "../../core/domain/work-item";
import { cx } from "../lib/cx";
import { Spinner } from "./spinner";

/** Lista desplegable bajo un campo. Su contenedor debe ser `relative`. */
export const SuggestionList = ({ children }: { children: ReactNode }) => (
  <ul role="listbox"
    className="absolute inset-x-0 top-full z-10 mt-1.5 max-h-72 min-w-64 overflow-auto rounded-panel bg-surface p-1.5 text-ink shadow-popover">
    {children}
  </ul>
);

/** Opción de una lista desplegable. Usa mousedown para elegir antes de que el campo pierda el foco. */
export const Suggestion = ({ onPick, selected = false, children }: { onPick: () => void; selected?: boolean; children: ReactNode }) => (
  <li role="option" aria-selected={selected} onMouseDown={(event) => { event.preventDefault(); onPick(); }}
    className={cx("cursor-pointer rounded-[10px] px-3 py-2 hover:bg-soft", selected && "bg-brand-soft")}>{children}</li>
);

export const PersonSuggestion = ({ person, onPick, selected }: { person: Person; onPick: () => void; selected?: boolean }) => (
  <Suggestion onPick={onPick} selected={selected}>
    <strong className="font-semibold">{person.name || person.email}</strong> <span className="text-sm text-muted">{person.email}</span>
  </Suggestion>
);

export const SuggestionNote = ({ children }: { children: ReactNode }) => <li className="px-3 py-2 text-sm text-muted">{children}</li>;

/** Indicación a la derecha, dentro del campo. */
export const FieldStatus = ({ children }: { children: ReactNode }) => (
  <span className="absolute top-1/2 right-3.5 -translate-y-1/2 text-[13px] font-semibold text-leaf-strong">{children}</span>
);

export const FieldLoading = () => <span className="absolute top-1/2 right-3.5 -translate-y-1/2 text-muted"><Spinner /></span>;
