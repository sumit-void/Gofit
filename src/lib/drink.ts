import { toast } from './feedback';
import { haptics } from './haptics';
import { useStore } from './store';

/** Logs water, and celebrates the glass that reaches the goal. */
export function drink(ml: number, day: string) {
  const { waterLog, profile, addWater } = useStore.getState();
  const before = waterLog[day] ?? 0;
  addWater(ml, day);
  if (before < profile.waterTarget && before + ml >= profile.waterTarget) {
    haptics.celebrate();
    toast('Water goal reached for the day');
  }
}
