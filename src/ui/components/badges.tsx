import type { ItemKind } from "../../core/domain/notification";
import { sameLabel, searchable } from "../../core/domain/text";
import { useConfig } from "../config";
import { Badge, type BadgeTone } from "./ui/badge";

type StateStage = "planning" | "doing" | "delivered" | "closed" | "removed" | "other";

/** Etapa de cada estado. Cubre los nombres de los procesos de Azure en español e inglés. */
const STAGES: [RegExp, StateStage][] = [
  [/planea|nuevo|new|propuest/, "planning"],
  [/curso|activ|progres|reabiert|devuelt/, "doing"],
  [/entregad|resuelt|resolved|pruebas|revision/, "delivered"],
  [/cerrad|closed|done|termin/, "closed"],
  [/removid|removed|cancel|rechaz/, "removed"],
];

export function stageOf(state: string): StateStage {
  const text = searchable(state);
  return STAGES.find(([pattern]) => pattern.test(text))?.[1] ?? "other";
}

const STAGE_TONES: Record<StateStage, BadgeTone> = {
  planning: "neutral", doing: "brand", delivered: "warning", closed: "success", removed: "danger", other: "neutral",
};

export const StateBadge = ({ state }: { state: string }) => <Badge tone={STAGE_TONES[stageOf(state)]}>{state}</Badge>;

type RowKind = ItemKind | "Reunión";
const KIND_TONES: Record<RowKind, BadgeTone> = { Bug: "danger", HU: "story", "Reunión": "brand" };

export const KindBadge = ({ kind }: { kind: RowKind }) => <Badge tone={KIND_TONES[kind]}>{kind}</Badge>;

/** "Bug" o "HU", como los nombra el equipo. */
export function useKindOf(): (type: string) => ItemKind {
  const { bugType } = useConfig();
  return (type) => (sameLabel(type, bugType) ? "Bug" : "HU");
}
