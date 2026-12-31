import { dayKey } from './dates';
import { learnHabits } from './schedule';
import { useStore } from './store';

export const currentHabits = () => {
  const s = useStore.getState();
  return learnHabits(s, dayKey(), s.prefs.firstDay);
};
export async function turnOnReminders(): Promise<boolean> { return false; }
export async function scheduleReminders(): Promise<void> {}
export function startReminders(): () => void { return () => {}; }
export async function allowNotifications(): Promise<boolean> { return false; }
