import { useState } from "react";
import type { ScriptAccess } from "../../core/domain/meeting";
import { sameAccount, searchable } from "../../core/domain/text";
import type { Person } from "../../core/domain/work-item";
import { MIN_QUERY_LENGTH, usePeopleSearch } from "../hooks/use-people-search";
import { FieldLoading, PersonSuggestion, Suggestion, SuggestionList, SuggestionNote } from "./suggestion-list";
import { Input } from "./ui/input";

const MAX_TEAM_RESULTS = 30;
const CLOSE_DELAY_MS = 150;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Props = {
  current: Person | null;
  team: Person[];
  directory: ScriptAccess | null;
  busy?: boolean;
  disabled: boolean;
  onPick: (person: Person) => void;
  /** Texto cuando no hay nadie elegido. */
  emptyText?: string;
};

function searchTeam(team: Person[], query: string): Person[] {
  const words = searchable(query).split(/\s+/).filter(Boolean);
  const matches = (person: Person) => words.every((word) => searchable(`${person.name} ${person.email}`).includes(word));
  return team.filter(matches).slice(0, MAX_TEAM_RESULTS);
}

/** Buscador de personas en el equipo de Azure y en el directorio de la empresa. */
export function AssigneePicker({ current, team, directory, busy = false, disabled, onPick, emptyText = "Sin asignar" }: Props) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const query = text.trim();
  const search = usePeopleSearch(directory, query, open);

  const inTeam = searchTeam(team, query);
  const isListed = (email: string, people: Person[]) => people.some((person) => sameAccount(person.email, email));
  const inDirectory = search.people.filter((person) => person.email && !isListed(person.email, inTeam));
  const typed = EMAIL.test(query) && !isListed(query, [...inTeam, ...inDirectory]) ? { name: query, email: query } : undefined;
  const first = inTeam[0] ?? inDirectory[0] ?? typed;

  const pick = (person: Person) => {
    setOpen(false);
    setText("");
    onPick({ name: person.name || person.email, email: person.email });
  };
  const emptyMessage = () => {
    if (search.loading) return "Buscando en el directorio…";
    if (query.length < MIN_QUERY_LENGTH) return `Escribe al menos ${MIN_QUERY_LENGTH} letras`;
    if (search.error) return `Sin resultados (directorio: ${search.error})`;
    return directory ? "Sin resultados" : "Sin resultados en el equipo (el directorio necesita el script de Calendar)";
  };

  return (
    <div className="relative min-w-64 max-md:min-w-0">
      <Input value={open ? text : current?.name || current?.email || emptyText} disabled={disabled} title={current?.email}
        placeholder="Buscar por nombre o email…" aria-label="Persona asignada (escribe para buscar)" autoComplete="off"
        onFocus={() => { setOpen(true); setText(""); }}
        onBlur={() => setTimeout(() => setOpen(false), CLOSE_DELAY_MS)}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") event.currentTarget.blur();
          if (event.key === "Enter" && first) pick(first);
        }} />
      {(busy || search.loading) && <FieldLoading />}
      {open && (
        <SuggestionList>
          {inTeam.map((person) => (
            <PersonSuggestion key={person.email} person={person} selected={person.email === current?.email} onPick={() => pick(person)} />
          ))}
          {!!inDirectory.length && <SuggestionNote>Directorio de la empresa</SuggestionNote>}
          {inDirectory.map((person) => <PersonSuggestion key={person.email} person={person} onPick={() => pick(person)} />)}
          {typed && <Suggestion onPick={() => pick(typed)}>Asignar a <strong>{query}</strong></Suggestion>}
          {!first && <SuggestionNote>{emptyMessage()}</SuggestionNote>}
        </SuggestionList>
      )}
    </div>
  );
}
