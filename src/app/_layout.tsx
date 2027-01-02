import React, { useEffect, useState } from 'react';
import { ActivityIndicator, AppState, StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Toast } from '../components/ui';
import { dayKey } from '../lib/dates';
import { toast } from '../lib/feedback';
import { setHapticsEnabled } from '../lib/haptics';
import '../lib/runTracking';
import { startCloud } from '../lib/cloud';
import { startLiveActivity } from '../lib/liveActivity';
import { startReminders } from '../lib/reminders';
import { syncSteps } from '../lib/steps';
import { checkForUpdate } from '../lib/updates';
import { ensureLoaded, useStore } from '../lib/store';
import { syncWidgets } from '../widgets';
import { colors } from '../lib/theme';

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const haptics = useStore((s) => s.runSettings.haptics);

  useEffect(() => {
    ensureLoaded().finally(() => setReady(true));
  }, []);

  const saveFailed = useStore((s) => s.saveFailed);
  useEffect(() => {
    if (saveFailed) toast('Your phone is full, so GoFit can\'t save. Free up some space.');
  }, [saveFailed]);

  useEffect(() => setHapticsEnabled(haptics), [haptics]);
  useEffect(() => {
    if (!ready) return;
    const stops = [syncWidgets(), startLiveActivity(), startReminders(), startCloud()];
    syncSteps();
    checkForUpdate(true);
    return () => stops.forEach((stop) => stop());
  }, [ready]);

  useEffect(() => {
    let day = dayKey();
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        useStore.getState().flush();
        return;
      }
      syncSteps();
      if (dayKey() !== day) {
        day = dayKey();
        useStore.getState().refreshDerived();
      }
    });
    return () => sub.remove();
  }, []);

  if (!ready) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.accent.green} />
        <StatusBar style="light" />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg.primary },
          animation: 'slide_from_right',
        }}
      />
      <Toast />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.primary },
  loading: { flex: 1, backgroundColor: colors.bg.primary, alignItems: 'center', justifyContent: 'center' },
});
