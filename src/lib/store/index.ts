import { create } from 'zustand';
import { dataActions } from './data';
import { INITIAL } from './defaults';
import { foodActions } from './food';
import { gymActions } from './gym';
import { profileActions } from './profile';
import { runExtraActions } from './runExtras';
import { runActions } from './runs';
import type { AppState } from './types';

export { DEFAULT_PREFS } from './defaults';
export type { ActivityResult, AppState, Backup, BackupData } from './types';

/** All app data and everything that can change it. Each area of the app has its own file in this folder. */
export const useStore = create<AppState>((set, get) => ({
  ...INITIAL,
  ...profileActions(set, get),
  ...gymActions(set, get),
  ...runActions(set, get),
  ...runExtraActions(set, get),
  ...foodActions(set, get),
  ...dataActions(set, get),
}));

let loading: Promise<void> | null = null;

/** Loads saved data once per process, so reopening the screen mid-run can't overwrite live state. */
export function ensureLoaded(): Promise<void> {
  loading ??= useStore.getState().loadData();
  return loading;
}
