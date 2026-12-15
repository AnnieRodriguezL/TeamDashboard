import { useState } from "react";
import type { ScriptAccess } from "../../../core/domain/meeting";
import type { Recipient } from "../../../core/domain/notification";
import { FieldLoading, FieldStatus, PersonSuggestion, SuggestionList } from "../../components/suggestion-list";
import { Alert } from "../../components/ui/alert";
import { FieldGroup, Hint } from "../../components/ui/field";
import { Input } from "../../components/ui/input";
import { MIN_QUERY_LENGTH, usePeopleSearch } from "../../hooks/use-people-search";

type Props = { directory: ScriptAccess | null; recipient: Recipient; onChange: (recipient: Recipient) => void };

/** Persona a mencionar en el chat. Elegida del directorio se menciona de verdad; escrita a mano va como texto. */
export function RecipientField({ directory, recipient, onChange }: Props) {
  const [focused, setFocused] = useState(false);
  const chosen = typeof recipient !== "string";
  const text = chosen ? recipient.name : recipient;
  const query = text.trim().replace(/^@/, "");
  const { people, detail, loading, error } = usePeopleSearch(directory, query, !chosen);
  const mentionable = people.filter((person) => person.id);
  const noMatches = !chosen && query.length >= MIN_QUERY_LENGTH && !loading && !people.length && !error;

  return (
    <FieldGroup label="A (busca por nombre o email)" width="grow">
      <div className="relative">
        <Input aria-label="A quién notificar" value={text} autoComplete="off" placeholder="Junior Ramirez"
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onChange={(event) => onChange(event.target.value)} />
        {loading && <FieldLoading />}
        {chosen && <FieldStatus>✓ se mencionará</FieldStatus>}
        {focused && !!mentionable.length && (
          <SuggestionList>
            {mentionable.map((person) => (
              <PersonSuggestion key={person.id} person={person}
                onPick={() => onChange({ id: person.id, name: person.name || person.email })} />
            ))}
          </SuggestionList>
        )}
      </div>
      {error && <Alert>No se pudo buscar personas: {error}</Alert>}
      {noMatches && (
        <Hint>
          Sin coincidencias: se enviará como texto “@{query}” (sin mención).
          {detail && <><br /><small>Detalle: {detail}</small></>}
        </Hint>
      )}
    </FieldGroup>
  );
}
