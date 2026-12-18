import type { Meta, StoryObj } from "@storybook/react";
import { Button } from "./button";

const meta = { title: "Base/Button", component: Button, args: { children: "Guardar" } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
export const Secondary: Story = { args: { variant: "secondary" } };
export const Ghost: Story = { args: { variant: "ghost" } };
export const Small: Story = { args: { size: "sm" } };
export const Disabled: Story = { args: { disabled: true } };
