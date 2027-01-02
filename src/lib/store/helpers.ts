import { dayKey } from '../dates';
import type { AppState, GetState, SetState } from './types';

export const today = () => dayKey();

export const generateId = (): string => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/** Remembers a removed id for a year, so merging with another phone can't bring it back. */
export function forget(set: SetState, get: GetState, id: string) {
  const cutoff = Date.now() - 365 * 86400000;
  const kept = Object.entries(get().deleted).filter(([, at]) => at > cutoff);
  set({ deleted: { ...Object.fromEntries(kept), [id]: Date.now() } });
}

type Lists = { [K in keyof AppState]: AppState[K] extends { id: string }[] ? K : never }[keyof AppState];

/** Deletes one entry from a list and saves. */
export function removeFrom(set: SetState, get: GetState, list: Lists, id: string) {
  forget(set, get, id);
  set((s) => ({ [list]: (s[list] as { id: string }[]).filter((item) => item.id !== id) }));
  get().saveData();
}
