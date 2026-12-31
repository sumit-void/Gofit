import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { useStore } from '../../lib/store';

const ROUTES = {
  run: '/(tabs)/run', gym: '/(tabs)/gym', food: '/(tabs)/nutrition', steps: '/steps', home: '/(tabs)',
} as const;

/** Where home-screen widgets land. */
export default function QuickAction() {
  const { action } = useLocalSearchParams<{ action: string }>();
  const ready = useStore((s) => s.isLoggedIn);
  useEffect(() => {
    if (ready && action === 'run' && !useStore.getState().activeRun) useStore.setState({ runRequested: true });
  }, [action, ready]);
  if (!ready) return <Redirect href="/(auth)/login" />;
  return <Redirect href={ROUTES[action as keyof typeof ROUTES] ?? ROUTES.home} />;
}
