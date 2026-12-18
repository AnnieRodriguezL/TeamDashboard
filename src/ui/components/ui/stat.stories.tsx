import type { Meta, StoryObj } from "@storybook/react";
import { Stat, StatGrid } from "./stat";

const meta: Meta = { title: "Base/Stat" };
export default meta;
type Story = StoryObj;

export const Grid: Story = {
  render: () => (
    <StatGrid>
      <Stat label="Horas" value="5 / 8" icon="clock" progress={{ value: 5, max: 8 }}>
        faltan 3 h
      </Stat>
      <Stat label="Bugs abiertos" value={4} icon="bug" tone="danger">
        2 sin asignar
      </Stat>
      <Stat label="HU cerradas" value={7} icon="list" tone="success">
        en el sprint
      </Stat>
    </StatGrid>
  ),
};
