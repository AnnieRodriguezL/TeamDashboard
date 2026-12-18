import type { Meta, StoryObj } from "@storybook/react";
import { Badge } from "./badge";
import { Cell, HeadCell, Table, TableRow } from "./table";

const meta: Meta = { title: "Base/Table" };
export default meta;
type Story = StoryObj;

export const Rows: Story = {
  render: () => (
    <Table
      head={
        <>
          <HeadCell width="narrow" />
          <HeadCell>Título</HeadCell>
          <HeadCell>Estado</HeadCell>
        </>
      }
    >
      <TableRow mode="selectable">
        <Cell>1</Cell>
        <Cell>Corregir filtro de fechas</Cell>
        <Cell>
          <Badge tone="brand">En curso</Badge>
        </Cell>
      </TableRow>
      <TableRow>
        <Cell>2</Cell>
        <Cell>Ajustar informe</Cell>
        <Cell>
          <Badge tone="success">Listo</Badge>
        </Cell>
      </TableRow>
      <TableRow mode="blocked">
        <Cell>3</Cell>
        <Cell muted>Esperando revisión</Cell>
        <Cell>
          <Badge tone="warning">Bloqueado</Badge>
        </Cell>
      </TableRow>
    </Table>
  ),
};
