import type { Meta, StoryObj } from "@storybook/react";
import { EmptyState } from "./empty-state";

const meta = { title: "Base/EmptyState", component: EmptyState, args: { children: "No tienes bugs asignados." } } satisfies Meta<
  typeof EmptyState
>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
