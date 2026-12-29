import { Alert, Platform } from 'react-native';
import { create } from 'zustand';
import { haptics } from './haptics';

interface ToastState {
  message: string | null;
  action?: { label: string; onPress: () => void };
  id: number;
}

export const useToast = create<ToastState>(() => ({ message: null, id: 0 }));

export function toast(message: string, action?: ToastState['action']) {
  useToast.setState((s) => ({ message, action, id: s.id + 1 }));
}

export function confirm(title: string, message: string, actionLabel: string, onConfirm: () => void) {
  haptics.warning();
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: actionLabel, style: 'destructive', onPress: onConfirm },
  ]);
}
