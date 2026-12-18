import type { Meta, StoryObj } from "@storybook/react";
import { Progress } from "./progress";

const meta = { title: "Base/Progress", component: Progress, args: { label: "Horas del día", value: 5, max: 8 } } satisfies Meta<
  typeof Progress
>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Partial: Story = {};
export const Complete: Story = { args: { value: 8 } };
