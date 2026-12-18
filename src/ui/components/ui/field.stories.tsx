import type { Meta, StoryObj } from "@storybook/react";
import { Button } from "./button";
import { Field, FieldGroup, Hint, Row } from "./field";
import { Input } from "./input";

const meta: Meta = { title: "Base/Field" };
export default meta;
type Story = StoryObj;

export const WithControl: Story = {
  render: () => (
    <Field label="Horas">
      <Input type="number" defaultValue={8} />
    </Field>
  ),
};

export const InRow: Story = {
  render: () => (
    <Row align="end">
      <Field label="Título" width="grow">
        <Input defaultValue="Corregir filtro" />
      </Field>
      <Field label="Horas" width="number">
        <Input type="number" defaultValue={2} />
      </Field>
      <Button>Agregar</Button>
    </Row>
  ),
};

export const Group: Story = {
  render: () => (
    <FieldGroup label="Evidencias">
      <Hint>Arrastra las imágenes aquí.</Hint>
    </FieldGroup>
  ),
};
