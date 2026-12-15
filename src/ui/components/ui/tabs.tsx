import { cx } from "../../lib/cx";

type Option<Id extends string> = { id: Id; label: string };
type Props<Id extends string> = { label: string; options: readonly Option<Id>[]; value: Id; onChange: (id: Id) => void };

/** Opciones excluyentes en forma de píldoras: filtros o documentos. */
export const Tabs = <Id extends string>({ label, options, value, onChange }: Props<Id>) => (
  <div role="tablist" aria-label={label} className="flex flex-wrap gap-2">
    {options.map((option) => (
      <button key={option.id} type="button" role="tab" aria-selected={option.id === value} onClick={() => onChange(option.id)}
        className={cx("cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
          option.id === value ? "bg-brand text-white" : "bg-soft text-ink hover:bg-brand-soft")}>
        {option.label}
      </button>
    ))}
  </div>
);
