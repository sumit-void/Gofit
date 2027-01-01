import { requireOptionalNativeModule } from 'expo';

export interface LiveState {
  kind: 'run' | 'gym';
  title: string;
  text: string;
  chip: string;
  progress: number;
  clockAt: number;
  countDown: boolean;
  color: string;
  actions: { id: string; label: string }[];
}

export interface StepBucket { start: number; steps: number; meters: number }

interface Subscription { remove(): void }

interface GoFitNativeModule {
  showRun(state: LiveState): boolean;
  showGym(state: LiveState, restEndsAt: number, buzz: boolean): void;
  hideRun(): void;
  hideGym(): void;
  /** Starts reading footsteps. False without the sensor or permission. */
  startMotion(): boolean;
  stopMotion(): void;
  /** Total steps at a moment, or -1 when unknown. */
  stepsAt(ms: number): number;
  setIsland(on: boolean): void;
  canFloat(): boolean;
  openFloatSettings(): void;
  phoneInfo(): { maker: string; sdk: number; oneUi: number };
  /** Opens developer options, or About phone when they aren't unlocked yet (returns false). */
  openDeveloperSettings(): boolean;
  canShowIsland(): boolean | null;
  openIslandSettings(): void;
  /** Opens the phone's speech window. Null when the user cancels. */
  listen(prompt: string, language: string): Promise<string | null>;
  stepsAvailable(): boolean;
  subscribeSteps(): Promise<void>;
  unsubscribeSteps(): Promise<void>;
  readSteps(startMs: number, endMs: number): Promise<StepBucket[]>;
  canInstallUpdates(): boolean;
  openInstallSettings(): void;
  downloadUpdate(url: string, sha256: string): Promise<string>;
  installUpdate(path: string): void;
  driveToken(interactive: boolean): Promise<string | null>;
  clearDriveToken(token: string): Promise<void>;
  addListener(event: 'onLiveAction', listener: (e: { id: string }) => void): Subscription;
  addListener(event: 'onUpdateProgress', listener: (e: { progress: number }) => void): Subscription;
}

/** Null on web, where these features don't exist. */
export const native = requireOptionalNativeModule<GoFitNativeModule>('GoFitNative');
