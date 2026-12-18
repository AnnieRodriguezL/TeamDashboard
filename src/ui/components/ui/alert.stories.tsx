import type { Meta, StoryObj } from "@storybook/react";
import { Alert } from "./alert";

const meta = { title: "Base/Alert", component: Alert, args: { children: "No se pudo conectar con Azure DevOps." } } satisfies Meta<
  typeof Alert
>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Danger: Story = {};
export const Warning: Story = { args: { tone: "warning", children: "El token vence en 3 días." } };
