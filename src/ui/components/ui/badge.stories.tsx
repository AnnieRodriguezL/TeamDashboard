import type { Meta, StoryObj } from "@storybook/react";
import { Badge } from "./badge";

const meta = { title: "Base/Badge", component: Badge, args: { children: "En curso" } } satisfies Meta<typeof Badge>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Neutral: Story = {};
export const Brand: Story = { args: { tone: "brand" } };
export const Success: Story = { args: { tone: "success", children: "Completado" } };
export const Warning: Story = { args: { tone: "warning", children: "Pendiente" } };
export const Danger: Story = { args: { tone: "danger", children: "Bloqueado" } };
export const Story_: Story = { name: "Story", args: { tone: "story", children: "HU" } };
