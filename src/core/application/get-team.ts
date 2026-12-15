import type { Person } from "../domain/work-item";
import type { TeamDirectory } from "../ports/work-items";

/** `me`: quien usa la app. Puede no estar entre los miembros del equipo. */
export type Team = { members: Person[]; me: Person };

export class GetTeam {
  constructor(private readonly directory: TeamDirectory) {}

  async execute(): Promise<Team> {
    const [members, me] = await Promise.all([this.directory.listMembers(), this.directory.currentUser()]);
    return { members, me };
  }
}
