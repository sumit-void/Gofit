import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Appear, Pressable, Sheet } from './ui';
import { toast } from '../lib/feedback';
import { useStore } from '../lib/store';
import { colors, fontSize, fontWeight, radius, spacing } from '../lib/theme';

type Action = { icon: keyof typeof Ionicons.glyphMap; label: string; hint: string; color: string; run: () => void };

export function QuickAdd() {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const turn = useRef(new Animated.Value(0)).current;
  const addWater = useStore((s) => s.addWater);
  const startWorkout = useStore((s) => s.startWorkout);

  useEffect(() => {
    Animated.spring(turn, { toValue: open ? 1 : 0, useNativeDriver: true, bounciness: 12 }).start();
  }, [open]);

  const go = (run: () => void) => () => { setOpen(false); run(); };
  const startRun = () => { useStore.setState({ runRequested: true }); router.navigate('/(tabs)/run'); };

  const actions: Action[] = [
    { icon: 'footsteps', label: 'Start a run', hint: 'GPS, map and pace', color: colors.brand.blue, run: startRun },
    { icon: 'barbell', label: 'Start a workout', hint: 'Add exercises as you go', color: colors.accent.green, run: () => { startWorkout('Quick Workout'); router.navigate('/(tabs)/gym'); } },
    { icon: 'restaurant', label: 'Log food', hint: 'Search 270+ foods', color: colors.status.warning, run: () => { useStore.setState({ foodRequested: true }); router.navigate('/(tabs)/nutrition'); } },
    { icon: 'barcode', label: 'Scan a packet', hint: 'Use your camera', color: '#F472B6', run: () => router.push('/food/barcode') },
    { icon: 'water', label: 'Glass of water', hint: '250 ml', color: colors.status.info, run: () => { addWater(250); toast('250 ml of water added'); } },
    { icon: 'scale', label: 'Log weight', hint: 'See your trend', color: '#A78BFA', run: () => { useStore.setState({ weightRequested: true }); router.navigate('/(tabs)/profile'); } },
  ];

  return (
    <>
      <View style={[styles.anchor, { bottom: insets.bottom + 72 }]} pointerEvents="box-none">
        <Pressable haptic="medium" onPress={() => setOpen(true)} onLongPress={startRun} delayLongPress={400} style={styles.fab}
          accessibilityLabel="Quick add" accessibilityHint="Hold to start a run">
          <Animated.View style={{ transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '135deg'] }) }] }}>
            <Ionicons name="add" size={30} color={colors.text.inverse} />
          </Animated.View>
        </Pressable>
      </View>
      <Sheet visible={open} onClose={() => setOpen(false)} title="What are you doing?">
        <View style={styles.grid}>
          {actions.map((a, i) => (
            <Appear key={a.label} index={i} style={styles.cell}>
              <Pressable haptic="medium" onPress={go(a.run)} style={styles.action}>
                <View style={[styles.icon, { backgroundColor: a.color + '26' }]}><Ionicons name={a.icon} size={22} color={a.color} /></View>
                <Text style={styles.label}>{a.label}</Text>
                <Text style={styles.hint}>{a.hint}</Text>
              </Pressable>
            </Appear>
          ))}
        </View>
        <Text style={styles.tip}>Tip: hold the + button to start a run right away.</Text>
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  anchor: { position: 'absolute', right: spacing.lg },
  fab: { width: 58, height: 58, borderRadius: 20, backgroundColor: colors.accent.green, alignItems: 'center', justifyContent: 'center', elevation: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
  cell: { width: '50%', padding: 5 },
  action: { backgroundColor: colors.bg.card, borderRadius: radius.lg, padding: spacing.lg, minHeight: 122 },
  icon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  label: { color: colors.text.primary, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  hint: { color: colors.text.secondary, fontSize: fontSize.xs, marginTop: 2 },
  tip: { color: colors.text.muted, fontSize: fontSize.xs, textAlign: 'center', marginTop: spacing.lg },
});
