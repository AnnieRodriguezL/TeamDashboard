import type { IsoDate } from "../domain/calendar-date";
import { AppError } from "../domain/errors";
import { findSprint, type Sprint } from "../domain/sprint";
import type { SprintCatalog } from "../ports/sprints";

/** Sprint al que pertenece una fecha; si ninguno la cubre, el actual. */
export class SprintResolver {
  constructor(private readonly sprints: SprintCatalog) {}

  async find(date: IsoDate): Promise<Sprint | null> {
    return findSprint(await this.sprints.list(), date) ?? this.sprints.current();
  }

  async require(date: IsoDate): Promise<Sprint> {
    const sprint = await this.find(date);
    if (!sprint) throw new AppError("not-found", "El equipo no tiene un sprint para esa fecha en Azure DevOps");
    return sprint;
  }
}
