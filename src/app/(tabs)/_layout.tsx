import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { QuickAdd } from '../../components/QuickAdd';
import { haptics } from '../../lib/haptics';
import { useStore } from '../../lib/store';
import { colors, fontSize, fontWeight } from '../../lib/theme';

const TABS: { name: string; title: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { name: 'index', title: 'Home', icon: 'grid' },
  { name: 'gym', title: 'Gym', icon: 'barbell' },
  { name: 'run', title: 'Run', icon: 'footsteps' },
  { name: 'nutrition', title: 'Nutrition', icon: 'nutrition' },
  { name: 'profile', title: 'Profile', icon: 'person' },
];

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const recording = useStore((s) => !!s.activeRun);
  const fullscreen = useStore((s) => s.runFullscreen);
  const training = useStore((s) => !!s.activeWorkout);

  const barStyle = {
    backgroundColor: colors.bg.secondary,
    borderTopColor: colors.border.subtle,
    borderTopWidth: 1,
    height: 60 + insets.bottom,
    paddingBottom: insets.bottom + 6,
    paddingTop: 6,
  };
  const badge = { minWidth: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent.green };

  return (
    <View style={StyleSheet.absoluteFill}>
    <Tabs
      screenListeners={{ tabPress: () => haptics.select() }}
      screenOptions={{
        headerShown: false,
        animation: 'shift',
        sceneStyle: { backgroundColor: colors.bg.primary },
        tabBarHideOnKeyboard: true,
        tabBarStyle: barStyle,
        tabBarActiveTintColor: colors.accent.green,
        tabBarInactiveTintColor: colors.text.secondary,
        tabBarLabelStyle: { fontSize: fontSize.xs, fontWeight: fontWeight.medium },
      }}
    >
      {TABS.map(({ name, title, icon }) => {
        const live = (name === 'run' && recording) || (name === 'gym' && training);
        return (
          <Tabs.Screen
            key={name} name={name}
            options={{
              title,
              tabBarBadge: live ? '' : undefined,
              tabBarBadgeStyle: badge,
              tabBarStyle: name === 'run' && fullscreen ? { display: 'none' } : barStyle,
              tabBarIcon: ({ color, size, focused }) => (
                <Ionicons
                  name={focused ? icon : (`${icon}-outline` as keyof typeof Ionicons.glyphMap)}
                  size={size} color={color as string}
                />
              ),
            }}
          />
        );
      })}
    </Tabs>
    {!fullscreen && !training && <QuickAdd />}
    </View>
  );
}
