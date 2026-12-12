import { getJson } from '../api/client.js';
import { useApiResource } from '../hooks/useApiResource.js';
import { CapabilityCard } from './CapabilityCard.js';
import { ResourceView } from './ResourceView.js';

type Entry = { teamName: string; totalPoints: number; rank: number };
type LeaderboardResponse = { leaderboard: Entry[] };

const loadLeaderboard = () => getJson<LeaderboardResponse>('/api/leaderboard');

export default function Leaderboard() {
  const state = useApiResource(loadLeaderboard);
  return (
    <CapabilityCard title="Leaderboard" description="Compare team point totals.">
      <ResourceView state={state} label="leaderboard" emptyMessage="No leaderboard scores yet." isEmpty={(data) => data.leaderboard.length === 0}>
        {({ leaderboard }) => (
          <table className="table">
            <thead>
              <tr><th scope="col">Rank</th><th scope="col">Team</th><th scope="col">Points</th></tr>
            </thead>
            <tbody>
              {leaderboard.map((entry) => (
                <tr key={entry.teamName}><td>{entry.rank}</td><td>{entry.teamName}</td><td>{entry.totalPoints}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </ResourceView>
    </CapabilityCard>
  );
}
