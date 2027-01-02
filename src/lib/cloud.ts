import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { native } from '../native';
import { mergeData } from './merge';
import { ensureLoaded, useStore } from './store';
import { cleanBackup } from './store/cleanBackup';

const KEY = 'gofit_cloud';
const FILE = 'gofit-backup.json';
const API = 'https://www.googleapis.com';

interface CloudState {
  on: boolean;
  email: string | null;
  lastSync: number;
  status: 'idle' | 'syncing' | 'error';
  error?: string;
}

export const useCloud = create<CloudState>(() => ({ on: false, email: null, lastSync: 0, status: 'idle' }));
export const cloudSupported = !!native;

const remember = () => {
  const { on, email, lastSync } = useCloud.getState();
  AsyncStorage.setItem(KEY, JSON.stringify({ on, email, lastSync })).catch(() => {});
};

class SignedOut extends Error {}

async function call(token: string, url: string, init: RequestInit = {}): Promise<Response> {
  const res = await fetch(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${token}` } });
  if (res.status === 401) {
    await native?.clearDriveToken(token).catch(() => {});
    throw new SignedOut();
  }
  if (!res.ok) throw new Error(`drive ${res.status}`);
  return res;
}

async function findFile(token: string): Promise<string | null> {
  const q = encodeURIComponent(`name = '${FILE}' and trashed = false`);
  const res = await call(token, `${API}/drive/v3/files?spaces=appDataFolder&orderBy=modifiedTime desc&fields=files(id)&q=${q}`);
  return (await res.json()).files?.[0]?.id ?? null;
}

async function upload(token: string, id: string | null, body: string): Promise<void> {
  const boundary = 'gofit-backup-boundary';
  const meta = id ? { name: FILE } : { name: FILE, parents: ['appDataFolder'] };
  await call(token, `${API}/upload/drive/v3/files${id ? `/${id}` : ''}?uploadType=multipart&fields=id`, {
    method: id ? 'PATCH' : 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body: `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${boundary}--`,
  });
}

let running: Promise<void> | null = null;

async function sync(token: string): Promise<{ restored: boolean }> {
  const id = await findFile(token);
  let restored = false;
  if (id) {
    const remote = cleanBackup(await (await call(token, `${API}/drive/v3/files/${id}?alt=media`)).json());
    if (remote) {
      const { activeRun, activeWorkout } = useStore.getState();
      const local = await useStore.getState().toBackup();
      const empty = !local.data.runs.length && !local.data.workouts.length && !Object.keys(local.data.meals).length;
      // A freshly installed app has default settings; the saved ones should win.
      const merged = mergeData(empty ? { ...local.data, changedAt: 0 } : local.data, remote.data);
      restored = remote.data.runs.length + remote.data.workouts.length + Object.keys(remote.data.meals ?? {}).length > 0;
      // Never swap data under a session that is being recorded; the next sync picks it up.
      if (!activeRun && !activeWorkout) await useStore.getState().restoreBackup({ ...remote, data: merged });
      else return { restored: false };
    }
  }
  await upload(token, id, JSON.stringify(await useStore.getState().toBackup()));
  useCloud.setState({ lastSync: Date.now() });
  return { restored };
}

const message = (e: unknown) => {
  const code = (e as { code?: string })?.code;
  if (code === 'ERR_NOT_CONFIGURED') return 'Google login isn\'t switched on for this app yet.';
  if (e instanceof SignedOut) return 'Please sign in to Google again.';
  return 'Couldn\'t reach Google Drive. Your data is safe on this phone.';
};

export async function signIn(): Promise<{ ok: boolean; restored: boolean }> {
  if (!native) return { ok: false, restored: false };
  useCloud.setState({ status: 'syncing', error: undefined });
  try {
    await ensureLoaded();
    const token = await native.driveToken(true);
    if (!token) { useCloud.setState({ status: 'idle' }); return { ok: false, restored: false }; }
    const about = await (await call(token, `${API}/drive/v3/about?fields=user(emailAddress,displayName)`)).json();
    const { restored } = await sync(token);
    useCloud.setState({ on: true, email: about.user?.emailAddress ?? null, status: 'idle' });
    remember();
    return { ok: true, restored };
  } catch (e) {
    useCloud.setState({ status: 'error', error: message(e) });
    return { ok: false, restored: false };
  }
}

export function syncNow(): Promise<void> {
  if (!native || !useCloud.getState().on) return Promise.resolve();
  running ??= (async () => {
    useCloud.setState({ status: 'syncing', error: undefined });
    try {
      const token = await native!.driveToken(false);
      if (!token) throw new SignedOut();
      await sync(token);
      useCloud.setState({ status: 'idle' });
      remember();
    } catch (e) {
      useCloud.setState({ status: 'error', error: message(e) });
    }
  })().finally(() => { running = null; });
  return running;
}

export function signOut(): void {
  useCloud.setState({ on: false, email: null, lastSync: 0, status: 'idle', error: undefined });
  remember();
}

export async function deleteCloudData(): Promise<boolean> {
  try {
    const token = await native?.driveToken(true);
    if (!token) return false;
    const id = await findFile(token);
    if (id) await call(token, `${API}/drive/v3/files/${id}`, { method: 'DELETE' });
    signOut();
    return true;
  } catch {
    return false;
  }
}

/** Saves after a finished activity, and when leaving the app if something changed. */
export function startCloud(): () => void {
  if (!native) return () => {};
  AsyncStorage.getItem(KEY).then((raw) => {
    if (!raw) return;
    useCloud.setState(JSON.parse(raw));
    if (Date.now() - useCloud.getState().lastSync > 6 * 3600000) syncNow();
  }).catch(() => {});
  const changed = () => useStore.getState().changedAt > useCloud.getState().lastSync;
  const app = AppState.addEventListener('change', (state) => {
    if (state === 'background' && changed() && Date.now() - useCloud.getState().lastSync > 10 * 60000) syncNow();
  });
  const stop = useStore.subscribe((s, p) => {
    if (s.runs.length > p.runs.length || s.workouts.length > p.workouts.length) setTimeout(() => { if (changed()) syncNow(); }, 4000);
  });
  return () => { app.remove(); stop(); };
}
