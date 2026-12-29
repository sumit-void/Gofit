import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Button, Pressable } from '../ui';
import { CoachSetup } from './CoachSetup';
import { haptics } from '../../lib/haptics';
import { useStore } from '../../lib/store';
import { beginRun, beginWorkout, useTodayPlan } from '../../lib/useCoach';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';

const ICONS = { done: 'checkmark-done', rest: 'moon', run: 'footsteps', gym: 'barbell' } as const;

export function CoachCard() {
  const ready = useStore((s) => s.profile.coachReady);
  const plan = useTodayPlan();
  const [setup, setSetup] = useState(false);

  const start = () => {
    haptics.heavy();
    if (plan.type === 'run') beginRun(plan.run);
    if (plan.type === 'gym') beginWorkout(plan.template);
  };

  return (
    <LinearGradient colors={['#14532D', '#12281B', colors.bg.card]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
      <View style={styles.head}>
        <Ionicons name={ready ? ICONS[plan.type] : 'fitness'} size={18} color={colors.accent.greenLight} />
        <Text style={styles.kicker}>{ready ? 'Your coach' : 'Meet your coach'}</Text>
      </View>
      <Text style={styles.title}>{ready ? plan.title : 'Get a plan that grows with you'}</Text>
      <Text style={styles.why}>
        {ready ? plan.why : 'Answer 8 quick questions. I\'ll pick your runs, weights and food targets, and raise them as you improve.'}
      </Text>
      {ready ? (
        <View style={styles.actions}>
          {(plan.type === 'run' || plan.type === 'gym') && (
            <Button title={plan.type === 'run' ? 'Start run' : 'Start workout'} onPress={start} style={{ flex: 1 }} />
          )}
          <Pressable onPress={() => router.push('/coach')} style={styles.more}><Text style={styles.moreText}>See full plan</Text></Pressable>
        </View>
      ) : (
        <Button title="Set up my coach" onPress={() => setSetup(true)} fullWidth style={{ marginTop: spacing.lg }} />
      )}
      <CoachSetup visible={setup} onClose={() => setSetup(false)} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, padding: spacing.xl, marginBottom: spacing.lg },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  kicker: { color: colors.accent.greenLight, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  title: { color: colors.text.primary, fontSize: 26, lineHeight: 32, fontWeight: fontWeight.bold, marginTop: spacing.sm },
  why: { color: '#C6D3CA', fontSize: fontSize.md, lineHeight: 21, marginTop: spacing.xs },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.lg },
  more: { flex: 1, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.1)' },
  moreText: { color: colors.text.primary, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
});
