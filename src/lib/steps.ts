import { PermissionsAndroid, Platform } from 'react-native';
import { native } from '../native';
import { parseDay, dayKey, shiftDay } from './dates';
import { mergeBuckets } from './stepStats';
import { ensureLoaded, useStore } from './store';

export const stepsSupported = (): boolean => {
  try { return !!native?.stepsAvailable(); } catch { return false; }
};

async function allowed(ask: boolean): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  if (Platform.Version < 29) return true;
  const permission = PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION;
  if (await PermissionsAndroid.check(permission)) return true;
  return ask && (await PermissionsAndroid.request(permission)) === PermissionsAndroid.RESULTS.GRANTED;
}

export async function turnOnSteps(): Promise<'on' | 'denied' | 'unsupported'> {
  if (!stepsSupported()) return 'unsupported';
  if (!(await allowed(true))) return 'denied';
  await native!.subscribeSteps();
  useStore.getState().updatePrefs({ steps: true });
  await syncSteps();
  return 'on';
}

export async function turnOffSteps(): Promise<void> {
  useStore.getState().updatePrefs({ steps: false });
  await native?.unsubscribeSteps();
}

let syncing: Promise<void> | null = null;

/** Pulls hourly counts recorded while the app was closed. The phone keeps about ten days. */
export function syncSteps(): Promise<void> {
  syncing ??= (async () => {
    await ensureLoaded();
    const s = useStore.getState();
    if (!s.prefs.steps || !native || !(await allowed(false))) return;
    // Subscribing again is harmless and repairs it after Play services clears its data.
    await native.subscribeSteps();
    const known = Object.keys(s.steps).sort().at(-1);
    const from = known && known > shiftDay(dayKey(), -9) ? shiftDay(known, -1) : shiftDay(dayKey(), -9);
    const buckets = await native.readSteps(parseDay(from).getTime(), Date.now());
    const steps = mergeBuckets(s.steps, buckets, s.profile.currentWeight || 70);
    const goal = s.prefs.stepGoal;
    const today = dayKey();
    const reached = (s.steps[today]?.steps ?? 0) < goal && (steps[today]?.steps ?? 0) >= goal;
    useStore.setState({ steps });
    if (reached) useStore.getState().refreshDerived(); else useStore.getState().saveData();
  })().catch(() => {}).finally(() => { syncing = null; });
  return syncing;
}
