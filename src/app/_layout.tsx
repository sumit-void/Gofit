import React, { useEffect, useState } from 'react';
import { ActivityIndicator, AppState, StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Toast } from '../components/ui';
import { dayKey } from '../lib/dates';
import { setHapticsEnabled } from '../lib/haptics';
import '../lib/runTracking';
import { useStore } from '../lib/store';
import { colors } from '../lib/theme';

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const haptics = useStore((s) => s.runSettings.haptics);

  useEffect(() => {
    useStore.getState().loadData().finally(() => setReady(true));
  }, []);

  useEffect(() => setHapticsEnabled(haptics), [haptics]);

  useEffect(() => {
    let day = dayKey();
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        useStore.getState().flush();
      } else if (dayKey() !== day) {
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
