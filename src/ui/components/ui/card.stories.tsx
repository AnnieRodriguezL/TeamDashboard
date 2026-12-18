import type { Meta, StoryObj } from "@storybook/react";
import { Button } from "./button";
import { Card, CardHeader, SectionTitle } from "./card";

const meta: Meta = { title: "Base/Card" };
export default meta;
type Story = StoryObj;

export const WithHeader: Story = {
  render: () => (
    <Card>
      <CardHeader
        title="Actividades"
        subtitle="Tus bugs y HU del sprint"
        action={
          <Button size="sm" variant="secondary">
            Actualizar
          </Button>
        }
      />
      <SectionTitle detail="3 elementos">En curso</SectionTitle>
    </Card>
  ),
};
