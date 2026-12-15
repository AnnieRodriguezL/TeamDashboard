import type { Activity } from "../../../core/application/get-day";
import type { ItemKind } from "../../../core/domain/notification";
import { KindBadge, StateBadge, useKindOf } from "../../components/badges";
import { ExternalLink } from "../../components/external-link";
import { Hint } from "../../components/ui/field";
import { Checkbox } from "../../components/ui/input";
import { Cell, HeadCell, Table, TableRow } from "../../components/ui/table";

type Props = { items: Activity[]; selected: number[]; kind: ItemKind | null; onChange: (ids: number[]) => void };

const plural = (kind: ItemKind | null) => (kind === "HU" ? "HUs" : "bugs");

/** Selección de bugs o de HUs, nunca mezclados: el primero que se marca fija el tipo. */
export function NotifyTable({ items, selected, kind, onChange }: Props) {
  const kindOf = useKindOf();
  const kindToSelect = kind ?? (items[0] ? kindOf(items[0].type) : null);
  const selectable = items.filter((item) => kindOf(item.type) === kindToSelect);
  const allSelected = !!selectable.length && selected.length === selectable.length;

  const toggle = (id: number) =>
    onChange(selected.includes(id) ? selected.filter((other) => other !== id) : [...selected, id]);

  return (
    <>
      <Hint>
        Bugs / HUs a notificar{" "}
        {kind ? `(solo ${plural(kind)}; desmarca todo para cambiar de tipo)` : "(solo bugs o solo HUs, sin mezclar)"}:
      </Hint>
      <Table head={<>
        <HeadCell width="narrow">
          <Checkbox aria-label={`Seleccionar todos los ${plural(kindToSelect)}`} checked={allSelected}
            onChange={() => onChange(allSelected ? [] : selectable.map((item) => item.id))} />
        </HeadCell>
        <HeadCell>Tipo</HeadCell><HeadCell>Actividad</HeadCell><HeadCell>Estado</HeadCell>
      </>}>
          {items.map((item) => {
            const allowed = !kind || kindOf(item.type) === kind;
            return (
              <TableRow key={item.id} mode={allowed ? "selectable" : "blocked"} onClick={() => allowed && toggle(item.id)}
                title={allowed ? undefined : `Ya elegiste ${plural(kind)}: no se pueden mezclar bugs y HUs`}>
                <Cell>
                  <Checkbox checked={selected.includes(item.id)} disabled={!allowed} aria-label={`Seleccionar ${item.id}`}
                    onChange={() => toggle(item.id)} onClick={(event) => event.stopPropagation()} />
                </Cell>
                <Cell><KindBadge kind={kindOf(item.type)} /></Cell>
                <Cell><ExternalLink href={item.url} onClick={(event) => event.stopPropagation()}>#{item.id} {item.title}</ExternalLink></Cell>
                <Cell muted><StateBadge state={item.state} />{item.changedToday && " cambiado hoy"}</Cell>
              </TableRow>
            );
          })}
          {!items.length && <TableRow><Cell colSpan={4} muted>No hay bugs ni HUs para notificar.</Cell></TableRow>}
      </Table>
    </>
  );
}
