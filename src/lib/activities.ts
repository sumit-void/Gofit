import type Ionicons from '@expo/vector-icons/Ionicons';
import { colors } from './theme';
import { ActivityType, RunSession, RunType } from './types';

type Icon = keyof typeof Ionicons.glyphMap;

export const ACTIVITY_TYPES: { key: ActivityType; label: string; noun: string; icon: Icon }[] = [
  { key: 'run', label: 'Run', noun: 'Run', icon: 'footsteps' },
  { key: 'walk', label: 'Walk', noun: 'Walk', icon: 'walk' },
  { key: 'hike', label: 'Hike', noun: 'Hike', icon: 'trail-sign' },
  { key: 'bike', label: 'Bike', noun: 'Ride', icon: 'bicycle' },
];

export const RUN_TYPES: { key: RunType; label: string; icon: Icon; desc: string }[] = [
  { key: 'easy', label: 'Easy', icon: 'walk-outline', desc: 'Relaxed pace' },
  { key: 'tempo', label: 'Tempo', icon: 'speedometer-outline', desc: 'Sustained effort' },
  { key: 'interval', label: 'Intervals', icon: 'pulse-outline', desc: 'High intensity' },
  { key: 'long', label: 'Long Run', icon: 'trail-sign-outline', desc: 'Distance focused' },
  { key: 'race', label: 'Race', icon: 'trophy-outline', desc: 'Competition pace' },
  { key: 'fartlek', label: 'Fartlek', icon: 'shuffle-outline', desc: 'Speed play' },
];

export const PR_LABELS: Record<string, string> = {
  '1km': '1K', '5km': '5K', '10km': '10K', half: 'Half Marathon', marathon: 'Marathon', longest: 'Longest Run',
};

const find = (type?: ActivityType) => ACTIVITY_TYPES.find((a) => a.key === type) ?? ACTIVITY_TYPES[0];
export const activityNoun = (type?: ActivityType) => find(type).noun;
export const activityIcon = (type?: ActivityType) => find(type).icon;

export function defaultTitle(startTime: string, type?: ActivityType): string {
  const h = new Date(startTime).getHours();
  const part = h < 5 ? 'Night' : h < 12 ? 'Morning' : h < 16 ? 'Afternoon' : h < 20 ? 'Evening' : 'Night';
  return `${part} ${activityNoun(type)}`;
}

export const activityTitle = (r: RunSession) => r.title || defaultTitle(r.startTime, r.activityType);

export function effortColor(effort: number): string {
  if (effort <= 3) return colors.accent.green;
  if (effort <= 5) return colors.brand.blue;
  if (effort <= 7) return colors.status.warning;
  return colors.status.error;
}
