import { useApiResource } from '../hooks/useApiResource.js';
import { CapabilityCard } from './CapabilityCard.js';
import { ResourceView } from './ResourceView.js';

type Activity = { _id?: string; type: string; minutes: number; points: number; occurredAt?: string };

export default function Activities() {
  const state = useApiResource<{ activities: Activity[] }>('/api/activities');
  return (
    <CapabilityCard title="Activities" description="Track student activity minutes and points.">
      <ResourceView state={state} label="activities" emptyMessage="No activities logged yet." isEmpty={(data) => data.activities.length === 0}>
        {({ activities }) => (
          <ul className="list-group">
            {activities.map((activity, index) => (
              <li key={activity._id ?? index} className="list-group-item">
                <strong>{activity.type}</strong>: {activity.minutes} min, {activity.points} points
              </li>
            ))}
          </ul>
        )}
      </ResourceView>
    </CapabilityCard>
  );
}
