import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Appear, Button, Card, Pressable } from '../components/ui';
import { CoachSetup } from '../components/coach/CoachSetup';
import { PromiseSetup } from '../components/coach/PromiseSetup';
import { WeekPromise } from '../components/coach/WeekPromise';
import { RunOptions } from '../components/coach/RunOptions';
import { exercises } from '../data/exercises';
import { adviseLift, LiftMove, planFood } from '../lib/coach';
import { useToday } from '../lib/dates';
import { toast } from '../lib/feedback';
import { useStore } from '../lib/store';
import { coachWords, weekReview } from '../lib/discipline';
import { updateCommitment, useDiscipline, useTodayPlan } from '../lib/useCoach';
import { colors, fontSize, fontWeight, radius, spacing } from '../lib/theme';

const MOVES: Record<LiftMove, { icon: keyof typeof Ionicons.glyphMap; color: string }> = {
  up: { icon: 'arrow-up-circle', color: colors.accent.green },
  reps: { icon: 'add-circle', color: colors.brand.blueLight },
  repeat: { icon: 'repeat', color: colors.status.warning },
  lighter: { icon: 'arrow-down-circle', color: colors.status.warning },
  comeback: { icon: 'refresh-circle', color: colors.status.warning },
  first: { icon: 'flag', color: colors.text.secondary },
};

export default function CoachScreen() {
  const insets = useSafeAreaInsets();
  const today = useToday();
  const plan = useTodayPlan();
  const profile = useStore((s) => s.profile);
  const workouts = useStore((s) => s.workouts);
  const meals = useStore((s) => s.meals);
  const measurements = useStore((s) => s.measurements);
  const updateProfile = useStore((s) => s.updateProfile);
  const [setup, setSetup] = useState(false);
  const [promise, setPromise] = useState(false);
  const d = useDiscipline();
  const c = profile.commitment;
  const now = new Date();
  const words = c && d ? coachWords(c, d, profile.name.split(' ')[0], today, now.getHours() * 60 + now.getMinutes()) : null;

  const recentLifts = [...new Set(workouts.flatMap((w) => w.exercises.map((e) => e.exerciseId)))].slice(0, 10)
    .map((id) => ({
      id,
      name: exercises.find((e) => e.id === id)?.name ?? workouts.flatMap((w) => w.exercises).find((e) => e.exerciseId === id)!.exerciseName,
      advice: adviseLift(id, workouts, today),
    }))
    .sort((a, b) => Number(b.advice.move === 'up') - Number(a.advice.move === 'up'));

  const food = planFood(profile, meals, measurements, today);
  const changed = food && (Math.abs(food.calorieTarget - profile.calorieTarget) >= 50 || Math.abs(food.proteinTarget - profile.proteinTarget) >= 5);

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} style={styles.iconBtn} accessibilityLabel="Back"><Ionicons name="arrow-back" size={22} color={colors.text.primary} /></Pressable>
        <Text style={styles.headerTitle}>Your coach</Text>
        <Pressable onPress={() => setSetup(true)} style={styles.iconBtn} accessibilityLabel="Change goals"><Ionicons name="options" size={20} color={colors.text.primary} /></Pressable>
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.huge }}>
        <Appear>
          {c && d && words ? (
            <>
              <Text style={styles.today}>{words.title}</Text>
              <Text style={styles.why}>{words.body}</Text>
              <Card style={{ marginTop: spacing.xl }}>
                <WeekPromise week={d.week} />
                <View style={styles.record}>
                  {[[String(d.inARow), 'in a row'], [String(d.bestRow), 'best row'], [d.promised ? `${Math.round((d.kept / d.promised) * 100)}%` : '--', 'kept, 4 weeks']].map(([v, l]) => (
                    <View key={l} style={styles.target}><Text style={styles.targetValue}>{v}</Text><Text style={styles.small}>{l}</Text></View>
                  ))}
                </View>
                <Text style={styles.small}>{weekReview(d)}</Text>
                {!!c.why && <Text style={styles.reason}>“{c.why}”</Text>}
                {d.today === 'excused'
                  ? <Button title="I'm ready again" onPress={() => { updateCommitment({ pausedFrom: undefined, pausedUntil: undefined }); toast('Welcome back'); }} style={{ marginTop: spacing.lg }} />
                  : <Button title="Change my promise" variant="secondary" onPress={() => setPromise(true)} style={{ marginTop: spacing.lg }} />}
              </Card>
            </>
          ) : (
            <>
              <Text style={styles.today}>{plan.title}</Text>
              <Text style={styles.why}>{plan.why}</Text>
              <Button title="Make my promise" onPress={() => setPromise(true)} style={{ marginTop: spacing.lg }} />
            </>
          )}
        </Appear>

        {profile.focus !== 'gym' && (
          <Appear index={1}>
            <Text style={styles.section}>Your next run</Text>
            <RunOptions />
          </Appear>
        )}

        {profile.focus !== 'run' && (
          <Appear index={2}>
            <Text style={styles.section}>Your next lifts</Text>
            {recentLifts.length === 0 ? (
              <Card style={{ marginBottom: spacing.xl }}>
                <Text style={styles.why}>Finish one workout and I'll tell you exactly what to lift next time.</Text>
                <Button title="Pick a workout" onPress={() => router.navigate('/(tabs)/gym')} style={{ marginTop: spacing.lg }} />
              </Card>
            ) : (
              <View style={{ gap: spacing.sm, marginBottom: spacing.xl }}>
                {recentLifts.map(({ id, name, advice }) => (
                  <View key={id} style={styles.lift}>
                    <Ionicons name={MOVES[advice.move].icon} size={24} color={MOVES[advice.move].color} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.liftName}>{name}</Text>
                      <Text style={[styles.liftHead, { color: MOVES[advice.move].color }]}>{advice.headline}</Text>
                      <Text style={styles.small}>{advice.why}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </Appear>
        )}

        <Appear index={3}>
          <Text style={styles.section}>Your food</Text>
          <Card>
            {food ? (
              <>
                <View style={styles.targets}>
                  {[[food.calorieTarget, 'kcal'], [`${food.proteinTarget}g`, 'protein'], [`${food.carbTarget}g`, 'carbs'], [`${food.fatTarget}g`, 'fat']].map(([v, l]) => (
                    <View key={l} style={styles.target}><Text style={styles.targetValue}>{v}</Text><Text style={styles.small}>{l}</Text></View>
                  ))}
                </View>
                <Text style={styles.small}>{food.why}</Text>
                {!food.adapted && <Text style={[styles.small, { marginTop: spacing.sm }]}>Log food most days and your weight twice a week. After two weeks I'll correct this from your real results.</Text>}
                {changed && (
                  <Button
                    title={`Use these (now ${profile.calorieTarget} kcal)`} style={{ marginTop: spacing.lg }}
                    onPress={() => {
                      const { calorieTarget, proteinTarget, carbTarget, fatTarget } = food;
                      updateProfile({ calorieTarget, proteinTarget, carbTarget, fatTarget });
                      toast('Targets updated');
                    }}
                  />
                )}
              </>
            ) : (
              <>
                <Text style={styles.why}>Tell me your age, height and weight and I'll work out your calories and protein.</Text>
                <Button title="Set up my coach" onPress={() => setSetup(true)} style={{ marginTop: spacing.lg }} />
              </>
            )}
          </Card>
        </Appear>

        <Text style={styles.safety}>
          These are suggestions from your own logs, not medical advice. Stop if something hurts, and skip a session when you're ill.
        </Text>
      </ScrollView>
      <PromiseSetup visible={promise} onClose={() => setPromise(false)} />
      <CoachSetup visible={setup} onClose={() => setSetup(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.primary },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  headerTitle: { color: colors.text.primary, fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.bg.card, alignItems: 'center', justifyContent: 'center' },
  today: { color: colors.text.primary, fontSize: fontSize.xxxl, lineHeight: 38, fontWeight: fontWeight.bold },
  why: { color: colors.text.secondary, fontSize: fontSize.md, lineHeight: 21, marginTop: spacing.xs },
  section: { color: colors.text.primary, fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginTop: spacing.xl, marginBottom: spacing.md },
  lift: { flexDirection: 'row', gap: spacing.lg, padding: spacing.lg, backgroundColor: colors.bg.card, borderRadius: radius.lg },
  liftName: { color: colors.text.secondary, fontSize: fontSize.sm },
  liftHead: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginVertical: 1 },
  small: { color: colors.text.secondary, fontSize: fontSize.sm, lineHeight: 18 },
  targets: { flexDirection: 'row', marginBottom: spacing.lg },
  target: { flex: 1, alignItems: 'center' },
  targetValue: { color: colors.text.primary, fontSize: fontSize.xl, fontWeight: fontWeight.bold },
  record: { flexDirection: 'row', marginVertical: spacing.xl },
  reason: { color: colors.accent.greenLight, fontSize: fontSize.md, fontStyle: 'italic', marginTop: spacing.md },
  safety: { color: colors.text.muted, fontSize: fontSize.xs, lineHeight: 16, textAlign: 'center', marginTop: spacing.xxl },
});
