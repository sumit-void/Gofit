import { Platform, Vibration } from 'react-native';
import * as Haptics from 'expo-haptics';

let enabled = true;

export function setHapticsEnabled(value: boolean) {
  enabled = value;
}

const run = (fn: () => Promise<void>) => {
  if (enabled) fn().catch(() => {});
};

// Long patterns go through Vibration: the short system haptics can't be felt with the phone in a pocket or armband.
const buzz = (pattern: number[]) => {
  if (enabled) Vibration.vibrate(Platform.OS === 'ios' ? 400 : pattern);
};

export const haptics = {
  select: () => run(() => Haptics.selectionAsync()),
  light: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  medium: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  heavy: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)),
  success: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  error: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
  countdownTick: () => buzz([0, 60]),
  start: () => buzz([0, 350]),
  pause: () => buzz([0, 120, 100, 120]),
  resume: () => buzz([0, 220]),
  split: () => buzz([0, 200, 120, 200, 120, 400]),
  restDone: () => buzz([0, 300, 150, 300, 150, 300]),
  celebrate: () => buzz([0, 80, 60, 80, 60, 80, 60, 350]),
};

export type HapticKind = 'select' | 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'none';

export function playHaptic(kind: HapticKind) {
  if (kind !== 'none') haptics[kind]();
}
