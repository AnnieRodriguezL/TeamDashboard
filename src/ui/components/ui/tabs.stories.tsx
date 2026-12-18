import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { Tabs } from "./tabs";

const OPTIONS = [
  { id: "all", label: "Todos" },
  { id: "bugs", label: "Bugs" },
  { id: "hu", label: "HU" },
] as const;

const meta: Meta = { title: "Base/Tabs" };
export default meta;
type Story = StoryObj;

const FiltersDemo = () => {
  const [value, setValue] = useState<(typeof OPTIONS)[number]["id"]>("all");
  return <Tabs label="Filtrar" options={OPTIONS} value={value} onChange={setValue} />;
};

export const Filters: Story = { render: () => <FiltersDemo /> };
