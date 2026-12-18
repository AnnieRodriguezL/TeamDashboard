import type { Meta, StoryObj } from "@storybook/react";
import { Checkbox, Input, SearchInput, Select, Textarea } from "./input";

const meta = { title: "Base/Input", component: Input, args: { placeholder: "Escribe aquí" } } satisfies Meta<typeof Input>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Text: Story = {};
export const Raised: Story = { args: { raised: true } };
export const Disabled: Story = { args: { disabled: true } };
export const Search: Story = { render: () => <SearchInput placeholder="Buscar persona" /> };
export const Dropdown: Story = {
  render: () => (
    <Select defaultValue="curso">
      <option value="plan">Planeación</option>
      <option value="curso">En curso</option>
    </Select>
  ),
};
export const LongText: Story = { render: () => <Textarea placeholder="Descripción" /> };
export const Check: Story = { render: () => <Checkbox defaultChecked aria-label="Seleccionar" /> };
