import { useCallback, useState, type FormEvent } from 'react';
import { getJson } from '../api/client.js';
import { useApiResource } from '../hooks/useApiResource.js';
import { CapabilityCard } from './CapabilityCard.js';
import { ResourceView } from './ResourceView.js';

type Suggestion = { _id?: string; title: string; focus?: string; minutes?: number; difficulty?: string; reason?: string };
type SuggestionsResponse = { suggestions: Suggestion[] };

const DEFAULT_EMAIL = 'mona@example.com';

export default function Workouts() {
  const [draft, setDraft] = useState(DEFAULT_EMAIL);
  const [email, setEmail] = useState(DEFAULT_EMAIL);
  const loadSuggestions = useCallback(
    () => getJson<SuggestionsResponse>(`/api/workouts/suggestions/${encodeURIComponent(email)}`),
    [email],
  );
  const state = useApiResource(loadSuggestions);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (draft.trim()) setEmail(draft.trim());
  }

  return (
    <CapabilityCard title="Workout suggestions" description="Recommend workouts from activity patterns.">
      <form className="mb-3" onSubmit={submit}>
        <label htmlFor="suggestion-email" className="form-label">Student email</label>
        <div className="input-group">
          <input id="suggestion-email" type="email" className="form-control" value={draft} onChange={(event) => setDraft(event.target.value)} />
          <button type="submit" className="btn btn-primary">Get suggestions</button>
        </div>
      </form>
      <ResourceView state={state} label="workout suggestions" emptyMessage="No workout suggestions available." isEmpty={(data) => data.suggestions.length === 0}>
        {({ suggestions }) => (
          <ul className="list-group">
            {suggestions.map((suggestion, index) => (
              <li key={suggestion._id ?? index} className="list-group-item">
                <strong>{suggestion.title}</strong>
                {suggestion.reason && <div>{suggestion.reason}</div>}
              </li>
            ))}
          </ul>
        )}
      </ResourceView>
    </CapabilityCard>
  );
}
