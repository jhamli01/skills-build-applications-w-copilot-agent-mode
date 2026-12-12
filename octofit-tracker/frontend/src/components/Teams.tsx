import { getJson } from '../api/client.js';
import { useApiResource } from '../hooks/useApiResource.js';
import { CapabilityCard } from './CapabilityCard.js';
import { ResourceView } from './ResourceView.js';

type Team = { _id?: string; name: string; mascot?: string; members?: string[] };
type TeamsResponse = { teams: Team[] };

const loadTeams = () => getJson<TeamsResponse>('/api/teams');

export default function Teams() {
  const state = useApiResource(loadTeams);
  return (
    <CapabilityCard title="Teams" description="Manage teams and members.">
      <ResourceView state={state} label="teams" emptyMessage="No teams created yet." isEmpty={(data) => data.teams.length === 0}>
        {({ teams }) => (
          <ul className="list-group">
            {teams.map((team, index) => (
              <li key={team._id ?? index} className="list-group-item">
                <strong>{team.name}</strong>
                {team.mascot && <span> (mascot: {team.mascot})</span>}
                <div>{team.members?.length ?? 0} members</div>
              </li>
            ))}
          </ul>
        )}
      </ResourceView>
    </CapabilityCard>
  );
}
