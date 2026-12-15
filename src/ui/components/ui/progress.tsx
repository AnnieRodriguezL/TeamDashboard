/** Barra de avance. Es un <progress> nativo: el ancho sale de `value` sin estilos en línea. */
export const Progress = ({ label, value, max }: { label: string; value: number; max: number }) => (
  <progress aria-label={label} value={Math.min(value, max)} max={max || 1}
    className="block h-1.5 w-full appearance-none overflow-hidden rounded-full border-0 bg-brand-soft [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-brand [&::-webkit-progress-bar]:bg-brand-soft [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-brand" />
);
