import { Redirect } from 'expo-router';
import { useStore } from '../lib/store';

export default function Index() {
  const isLoggedIn = useStore((s) => s.isLoggedIn);
  if (isLoggedIn) return <Redirect href="/(tabs)" />;
  return <Redirect href="/(auth)/login" />;
}
