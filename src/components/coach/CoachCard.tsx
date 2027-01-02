import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Button, Pressable } from '../ui';
import { CantToday } from './CantToday';
import { CoachSetup } from './CoachSetup';
import { PromiseSetup } from './PromiseSetup';
import { WeekPromise } from './WeekPromise';
import { shortRun, shortWorkout } from '../../lib/coach';
import { useToday } from '../../lib/dates';
import { coachWords } from '../../lib/discipline';
import { haptics } from '../../lib/haptics';
import { useStore } from '../../lib/store';
import { beginRun, beginWorkout, useDiscipline, useTodayPlan } from '../../lib/useCoach';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';

export function CoachCard() {
  const today = useToday();
  const profile = useStore((s) => s.profile);
  const plan = useTodayPlan();
  const d = useDiscipline();
  const [sheet, setSheet] = useState<'coach' | 'promise' | 'cant' | null>(null);
  const c = profile.commitment;
  const ready = profile.coachReady;
  const now = new Date();
  const words = c && d ? coachWords(c, d, profile.name.split(' ')[0], today, now.getHours() * 60 + now.getMinutes()) : null;
  const canStart = plan.type === 'run' || plan.type === 'gym';

  const start = () => {
    haptics.heavy();
    if (plan.type === 'run') beginRun(plan.run);
    if (plan.type === 'gym') beginWorkout(plan.template);
  };
  const startShort = () => {
    haptics.heavy();
    if (plan.type === 'gym') beginWorkout(shortWorkout(plan.template));
    else beginRun(shortRun);
  };

  return (
    <LinearGradient colors={['#14532D', '#12281B', colors.bg.card]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
      <View style={styles.head}>
        <Ionicons name="fitness" size={18} color={colors.accent.greenLight} />
        <Text style={styles.kicker}>{ready ? 'Your coach' : 'Meet your coach'}</Text>
        {!!d && d.inARow > 0 && <Text style={styles.row}>{d.inARow} in a row</Text>}
      </View>

      {!ready ? (
        <>
          <Text style={styles.title}>Get a plan that grows with you</Text>
          <Text style={styles.why}>Answer 8 quick questions. I'll pick your runs, weights and food targets, and raise them as you improve.</Text>
          <Button title="Set up my coach" onPress={() => setSheet('coach')} fullWidth style={{ marginTop: spacing.lg }} />
        </>
      ) : !words || !d ? (
        <>
          <Text style={styles.title}>{plan.title}</Text>
          <Text style={styles.why}>A plan only works if you keep it. Pick your days and time, and I'll help you show up.</Text>
          <Button title="Make my promise" onPress={() => setSheet('promise')} fullWidth style={{ marginTop: spacing.lg }} />
          <View style={styles.links}>
            {canStart && <Pressable onPress={start}><Text style={styles.link}>Start now</Text></Pressable>}
            <Pressable onPress={() => router.push('/coach')}><Text style={styles.link}>See full plan</Text></Pressable>
          </View>
        </>
      ) : (
        <>
          <Text style={styles.title}>{words.title}</Text>
          <Text style={styles.why}>{words.body}</Text>
          <View style={styles.week}><WeekPromise week={d.week} /></View>
          {d.missesInARow >= 3 && d.today !== 'kept' ? (
            <Button title="Change my promise" onPress={() => setSheet('promise')} fullWidth />
          ) : canStart ? (
            <>
              <Button title={`Start: ${plan.title}`} onPress={start} fullWidth />
              <View style={styles.links}>
                <Pressable onPress={startShort}><Text style={styles.link}>Just 10 minutes</Text></Pressable>
                {d.today === 'today' && <Pressable onPress={() => setSheet('cant')}><Text style={styles.link}>I can't today</Text></Pressable>}
                <Pressable onPress={() => router.push('/coach')}><Text style={styles.link}>Full plan</Text></Pressable>
              </View>
            </>
          ) : (
            <Pressable onPress={() => router.push('/coach')} style={styles.more}><Text style={styles.moreText}>See full plan</Text></Pressable>
          )}
        </>
      )}
      <CoachSetup visible={sheet === 'coach'} onClose={() => setSheet(useStore.getState().profile.coachReady && !c ? 'promise' : null)} />
      <PromiseSetup visible={sheet === 'promise'} onClose={() => setSheet(null)} />
      <CantToday visible={sheet === 'cant'} onClose={() => setSheet(null)} onShort={startShort} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, padding: spacing.xl, marginBottom: spacing.lg },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  kicker: { flex: 1, color: colors.accent.greenLight, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  row: { color: '#fff', fontSize: fontSize.sm, fontWeight: fontWeight.bold, backgroundColor: 'rgba(255,255,255,0.14)', paddingHorizontal: spacing.md, paddingVertical: 3, borderRadius: radius.full, overflow: 'hidden' },
  title: { color: colors.text.primary, fontSize: 26, lineHeight: 32, fontWeight: fontWeight.bold, marginTop: spacing.sm },
  why: { color: '#C6D3CA', fontSize: fontSize.md, lineHeight: 21, marginTop: spacing.xs },
  week: { marginVertical: spacing.xl },
  links: { flexDirection: 'row', justifyContent: 'space-around', marginTop: spacing.lg },
  link: { color: '#D4E7DA', fontSize: fontSize.sm, fontWeight: fontWeight.semibold, paddingVertical: spacing.xs },
  more: { height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.1)' },
  moreText: { color: colors.text.primary, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
});
