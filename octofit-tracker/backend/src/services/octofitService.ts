import { Types } from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;
// One point per minute keeps leaderboard totals easy to reason about.
const POINTS_PER_MINUTE = 1;
const RECENT_ACTIVITY_LIMIT = 5;

const ACTIVITY_FOCUS: Record<string, string> = {
  run: 'endurance',
  walk: 'endurance',
  cycle: 'endurance',
  swim: 'endurance',
  strength: 'strength',
  lift: 'strength',
  yoga: 'mobility',
  stretch: 'mobility',
};

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function asRecord(input: unknown): Record<string, unknown> {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw httpError(400, 'Request body must be a JSON object');
  }
  return input as Record<string, unknown>;
}

function requireObjectId(value: unknown, field: string) {
  if (typeof value !== 'string' || !OBJECT_ID_PATTERN.test(value)) {
    throw httpError(400, `${field} must be a valid id`);
  }
  return new Types.ObjectId(value);
}

function requireText(value: unknown, field: string) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw httpError(400, `${field} is required`);
  }
  return value.trim();
}

function focusOf(activityType: string) {
  return ACTIVITY_FOCUS[activityType] ?? activityType;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  const body = asRecord(input);
  const userId = requireObjectId(body.userId, 'userId');
  const teamId = requireObjectId(body.teamId, 'teamId');
  const type = requireText(body.type, 'type').toLowerCase();
  const minutes = body.minutes;
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    throw httpError(400, 'minutes must be a positive number');
  }
  const [user, team] = await Promise.all([User.exists({ _id: userId }), Team.exists({ _id: teamId })]);
  if (!user) throw httpError(404, 'User not found');
  if (!team) throw httpError(404, 'Team not found');

  const activity = await Activity.create({
    user: userId,
    team: teamId,
    type,
    minutes,
    points: Math.round(minutes * POINTS_PER_MINUTE),
    occurredAt: new Date(),
  });
  return activity.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  const body = asRecord(input);
  const name = requireText(body.name, 'name');
  const mascot = requireText(body.mascot, 'mascot');
  const rawMembers = body.members ?? [];
  if (!Array.isArray(rawMembers)) throw httpError(400, 'members must be an array of user ids');
  const members = rawMembers.map((member) => requireObjectId(member, 'members'));

  const team = await Team.create({ name, mascot, members });
  return team.toObject();
}

export async function getLeaderboard() {
  const [teams, totals] = await Promise.all([
    Team.find().select('name').lean(),
    Activity.aggregate<{ _id: Types.ObjectId; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const pointsByTeam = new Map(totals.map((total) => [total._id.toString(), total.totalPoints]));
  return teams
    .map((team) => ({
      teamId: team._id,
      teamName: team.name,
      totalPoints: pointsByTeam.get(team._id.toString()) ?? 0,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

function mostCommon(values: string[]) {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  // Map preserves insertion order and sort is stable, so ties go to the newest value (input is newest first).
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.trim().toLowerCase() }).lean();
  if (!user) throw httpError(404, 'No user found for that email');

  const recent = await Activity.find({ user: user._id })
    .sort({ occurredAt: -1 })
    .limit(RECENT_ACTIVITY_LIMIT)
    .lean();
  const recentFocus = mostCommon(recent.map((activity) => focusOf(activity.type)));
  const focus = recentFocus ?? user.fitnessGoal.toLowerCase();
  const recentType = mostCommon(recent.filter((activity) => focusOf(activity.type) === recentFocus).map((activity) => activity.type));
  const basis = recentFocus ? `your recent ${recentType} activity` : `your ${user.fitnessGoal} fitness goal`;

  const workouts = await Workout.find().lean();
  const matches = (workout: { focus: string }) => workout.focus.toLowerCase() === focus;
  return [...workouts.filter(matches), ...workouts.filter((workout) => !matches(workout))].map((workout) => ({
    ...workout,
    reason: matches(workout) ? `Builds ${workout.focus} to match ${basis}.` : `Adds variety beyond ${basis}.`,
  }));
}
