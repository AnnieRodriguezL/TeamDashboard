import type { IsoDate } from "./calendar-date";

export type Sprint = { name: string; path: string; startDate?: string; finishDate?: string };

const dayOf = (iso?: string) => iso?.slice(0, 10);

/** Sprint que contiene la fecha, con inicio y fin inclusivos. */
export const findSprint = (sprints: readonly Sprint[], date: IsoDate): Sprint | undefined =>
  sprints.find((sprint) => {
    const start = dayOf(sprint.startDate);
    const finish = dayOf(sprint.finishDate);
    return !!start && !!finish && start <= date && date <= finish;
  });

/** Último tramo de la ruta: "Proyecto\\Sprint 53" → "Sprint 53". */
export const sprintName = (path: string): string => path.slice(path.lastIndexOf("\\") + 1);
