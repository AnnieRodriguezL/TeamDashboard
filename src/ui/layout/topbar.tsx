import { Icon } from "../components/icon";
import { BusyLabel } from "../components/spinner";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";

type Props = {
  title: string;
  subtitle: string;
  date: string;
  loading: boolean;
  onDateChange: (date: string) => void;
  onReload: () => void;
};

/** Título de la pestaña, fecha de trabajo y recarga. */
export const Topbar = ({ title, subtitle, date, loading, onDateChange, onReload }: Props) => (
  <header className="flex flex-wrap items-end justify-between gap-4">
    <div className="flex flex-col items-start gap-1.5">
      <Badge tone="brand">{subtitle}</Badge>
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
    </div>
    <div className="flex items-center gap-3">
      <Input raised type="date" value={date} aria-label="Fecha"
        onChange={(event) => { if (event.target.value) onDateChange(event.target.value); }} />
      <Button onClick={onReload} disabled={loading}>
        {!loading && <Icon name="refresh" size="sm" />}
        <BusyLabel busy={loading} busyText="Cargando…">Recargar</BusyLabel>
      </Button>
    </div>
  </header>
);
