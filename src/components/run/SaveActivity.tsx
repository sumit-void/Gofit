import React, { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Pressable } from '../ui';
import { activityNoun, defaultTitle, effortColor } from '../../lib/activities';
import { formatDuration, formatPace } from '../../lib/calculators';
import { confirm, toast } from '../../lib/feedback';
import { activeSeconds } from '../../lib/runEngine';
import { stopTracking } from '../../lib/runTracking';
import { useStore } from '../../lib/store';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';

const EFFORT_LABELS = ['Very easy', 'Easy', 'Light', 'Moderate', 'Steady', 'Challenging', 'Hard', 'Very hard', 'Maximal', 'All out'];

export function SaveActivity({ onBack }: { onBack: () => void }) {
  const insets = useSafeAreaInsets();
  const run = useStore((s) => s.activeRun)!;
  const held = useStore((s) => s.rideHeld);
  const swapRide = useStore((s) => s.swapRide);
  const completeRun = useStore((s) => s.completeRun);
  const discardRun = useStore((s) => s.discardRun);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [effort, setEffort] = useState<number | null>(null);
  const placeholder = defaultTitle(run.startTime, run.activityType);
  const extra = held ? held.distance - run.distance : 0;
  const noun = activityNoun(run.activityType).toLowerCase();

  const save = () => {
    stopTracking().catch(() => {});
    completeRun({ title: title.trim() || placeholder, notes: notes.trim() || undefined, perceivedEffort: effort ?? undefined });
  };
  const discard = () => confirm(`Discard this ${noun}?`, 'It will be deleted for good.', 'Discard', () => {
    stopTracking().catch(() => {});
    discardRun();
    toast('Activity discarded');
  });

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.root}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: spacing.lg, paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xxl }}
      >
        <Pressable onPress={onBack} style={styles.back}>
          <Ionicons name="chevron-back" size={20} color={colors.brand.blueLight} />
          <Text style={styles.backText}>Back to {noun}</Text>
        </Pressable>
        <Text style={styles.heading}>Save activity</Text>

        <View style={styles.stats}>
          {[
            [run.distance.toFixed(2), 'km'],
            [formatDuration(activeSeconds(run, Date.now())), 'time'],
            [formatPace(run.avgPace), '/km'],
          ].map(([value, label]) => (
            <View key={label} style={styles.stat}>
              <Text style={styles.statValue}>{value}</Text>
              <Text style={styles.statLabel}>{label}</Text>
            </View>
          ))}
        </View>
        {run.distance < 0.05 && (
          <Text style={styles.short}>Almost no distance was recorded. You may want to discard this one.</Text>
        )}

        {Math.abs(extra) >= 0.05 && (
          <View style={styles.ride}>
            <Text style={styles.rideText}>{extra > 0
              ? `${extra.toFixed(2)} km looked like a vehicle, so it isn't counted.`
              : `${(-extra).toFixed(2)} km that looked like a vehicle is counted.`}</Text>
            <Pressable onPress={swapRide} style={styles.rideBtn}><Text style={styles.rideLink}>{extra > 0 ? 'That was me, count it' : 'Leave it out'}</Text></Pressable>
          </View>
        )}

        <Text style={styles.label}>Title</Text>
        <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder={placeholder} placeholderTextColor={colors.text.muted} />

        <Text style={styles.label}>How did it feel?{effort ? `  ${EFFORT_LABELS[effort - 1]}` : ''}</Text>
        <View style={styles.efforts}>
          {EFFORT_LABELS.map((name, i) => {
            const n = i + 1;
            const on = effort !== null && n <= effort;
            return (
              <Pressable
                key={n} haptic="select" onPress={() => setEffort(effort === n ? null : n)} hitSlop={2}
                accessibilityLabel={`Effort ${n}, ${name}`}
                style={[styles.effort, on && { backgroundColor: effortColor(effort) }]}
              >
                <Text style={[styles.effortText, on && { color: '#fff' }]}>{n}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.label}>Notes</Text>
        <TextInput
          style={[styles.input, styles.notes]} value={notes} onChangeText={setNotes} multiline
          placeholder="How was the route, the weather, your legs?" placeholderTextColor={colors.text.muted}
        />

        <Button title="Save activity" size="lg" onPress={save} fullWidth style={{ marginTop: spacing.xxl }} />
        <Button title="Discard" variant="danger" size="lg" onPress={discard} fullWidth style={{ marginTop: spacing.md }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  ride: { marginTop: spacing.lg, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: 'rgba(245,158,11,0.14)' },
  rideText: { color: colors.text.primary, fontSize: fontSize.md, lineHeight: 21 },
  rideBtn: { height: 44, justifyContent: 'center' },
  rideLink: { color: colors.brand.blueLight, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  root: { flex: 1, backgroundColor: colors.bg.primary },
  back: { flexDirection: 'row', alignItems: 'center', gap: 2, alignSelf: 'flex-start', paddingVertical: spacing.sm },
  backText: { color: colors.brand.blueLight, fontSize: fontSize.md, fontWeight: fontWeight.medium },
  heading: { fontSize: fontSize.xxxl, fontWeight: fontWeight.bold, color: colors.text.primary, marginBottom: spacing.lg },
  stats: { flexDirection: 'row', backgroundColor: colors.bg.card, borderRadius: radius.lg, paddingVertical: spacing.lg },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, color: colors.text.primary, fontVariant: ['tabular-nums'] },
  statLabel: { fontSize: fontSize.xs, color: colors.text.secondary, marginTop: 2 },
  short: { color: colors.status.warning, fontSize: fontSize.sm, marginTop: spacing.md },
  label: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.text.secondary, marginTop: spacing.xl, marginBottom: spacing.sm },
  input: {
    backgroundColor: colors.bg.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border.subtle,
    padding: spacing.lg, fontSize: fontSize.md, color: colors.text.primary,
  },
  notes: { minHeight: 90, textAlignVertical: 'top' },
  efforts: { flexDirection: 'row', gap: 5 },
  effort: { flex: 1, height: 44, borderRadius: radius.sm, backgroundColor: colors.bg.elevated, alignItems: 'center', justifyContent: 'center' },
  effortText: { fontSize: fontSize.sm, fontWeight: fontWeight.bold, color: colors.text.secondary },
});
