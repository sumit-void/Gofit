import Constants from 'expo-constants';
import { create } from 'zustand';
import { native } from '../native';
import { haptics } from './haptics';
import { isNewer, readRelease, Release } from './versions';

const LATEST = 'https://api.github.com/repos/sumit-void/Gofit/releases/latest';
export const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';

interface UpdateState {
  status: 'idle' | 'checking' | 'current' | 'available' | 'downloading' | 'ready' | 'error';
  release: Release | null;
  progress: number;
  file: string | null;
  error?: string;
}

export const useUpdates = create<UpdateState>(() => ({ status: 'idle', release: null, progress: 0, file: null }));

let lastCheck = 0;

export async function checkForUpdate(quiet = false): Promise<void> {
  if (!native) return;
  const { status } = useUpdates.getState();
  if (status === 'checking' || status === 'downloading' || status === 'ready') return;
  if (quiet && Date.now() - lastCheck < 24 * 3600000) return;
  lastCheck = Date.now();
  if (!quiet) useUpdates.setState({ status: 'checking', error: undefined });
  try {
    const res = await fetch(LATEST, { headers: { Accept: 'application/vnd.github+json' } });
    if (!res.ok && res.status !== 404) throw new Error('unreachable');
    const release = res.ok ? readRelease(await res.json()) : null;
    if (release && isNewer(release.version, APP_VERSION)) useUpdates.setState({ status: 'available', release });
    else useUpdates.setState({ status: 'current', release: null });
  } catch {
    useUpdates.setState(quiet ? { status: 'idle' } : { status: 'error', error: 'Couldn\'t check. Are you online?' });
  }
}

export async function downloadUpdate(): Promise<void> {
  const { release } = useUpdates.getState();
  if (!native || !release) return;
  useUpdates.setState({ status: 'downloading', progress: 0 });
  const sub = native.addListener('onUpdateProgress', ({ progress }) => useUpdates.setState({ progress }));
  try {
    const file = await native.downloadUpdate(release.url, release.sha256);
    haptics.success();
    useUpdates.setState({ status: 'ready', file, progress: 1 });
    installUpdate();
  } catch {
    useUpdates.setState({ status: 'error', error: 'The download didn\'t finish. Try again.' });
  } finally {
    sub.remove();
  }
}

/** Android asks once for permission to install, then shows its own Install button every time. */
export function installUpdate(): void {
  const { file } = useUpdates.getState();
  if (!native || !file) return;
  if (native.canInstallUpdates()) native.installUpdate(file);
  else native.openInstallSettings();
}
