import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Button, Pressable, Sheet } from '../ui';
import { formatDuration } from '../../lib/calculators';
import { confirm, toast } from '../../lib/feedback';
import { flatten, PRESETS, totalSeconds } from '../../lib/intervals';
import { useStore } from '../../lib/store';
import { IntervalWorkout } from '../../lib/types';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';

export function IntervalPicker({ visible, onClose, onStart }: {
  visible: boolean; onClose: () => void; onStart: (w: IntervalWorkout) => void;
}) {
  const saved = useStore((s) => s.intervalWorkouts);
  const add = useStore((s) => s.addIntervalWorkout);
  const remove = useStore((s) => s.deleteIntervalWorkout);
  const [building, setBuilding] = useState(false);
  const [warmup, setWarmup] = useState(5);
  const [work, setWork] = useState(60);
  const [rest, setRest] = useState(60);
  const [repeats, setRepeats] = useState(6);

  const custom: Omit<IntervalWorkout, 'id'> = {
    name: `${repeats} × ${formatDuration(work)}`, repeats, warmupSeconds: warmup * 60, cooldownSeconds: 300,
    steps: [{ type: 'run', label: 'Fast', durationSeconds: work }, { type: 'recover', label: 'Easy', durationSeconds: rest }],
  };

  return (
    <Sheet visible={visible} onClose={() => { setBuilding(false); onClose(); }} title={building ? 'Build a session' : 'Guided intervals'}>
      {building ? (
        <>
          <Stepper label="Warm up" value={`${warmup} min`} onChange={(d) => setWarmup(Math.min(20, Math.max(0, warmup + d)))} />
          <Stepper label="Fast" value={formatDuration(work)} onChange={(d) => setWork(Math.min(900, Math.max(15, work + d * 15)))} />
          <Stepper label="Easy" value={formatDuration(rest)} onChange={(d) => setRest(Math.min(600, Math.max(15, rest + d * 15)))} />
          <Stepper label="Repeats" value={`${repeats}`} onChange={(d) => setRepeats(Math.min(30, Math.max(1, repeats + d)))} />
          <Text style={styles.total}>{formatDuration(totalSeconds(flatten({ ...custom, id: '' })))} in total, with a 5 minute cool-down</Text>
          <Button title="Save session" size="lg" fullWidth onPress={() => { add(custom); setBuilding(false); toast('Session saved'); }} />
        </>
      ) : (
        <>
          <Text style={styles.intro}>Your phone buzzes at every change, so you don't have to look at it.</Text>
          {[...saved, ...PRESETS].map((w) => (
            <Pressable
              key={w.id} haptic="heavy" onPress={() => onStart(w)} style={styles.item}
              onLongPress={saved.includes(w) ? () => confirm(`Delete ${w.name}?`, 'Past runs are kept.', 'Delete', () => remove(w.id)) : undefined}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{w.name}</Text>
                <Text style={styles.meta}>
                  {w.repeats} × {formatDuration(w.steps[0].durationSeconds ?? 0)} {w.steps[0].label.toLowerCase()}, {formatDuration(w.steps[1]?.durationSeconds ?? 0)} {w.steps[1]?.label.toLowerCase()}
                </Text>
              </View>
              <Text style={styles.time}>{Math.round(totalSeconds(flatten(w)) / 60)} min</Text>
              <Ionicons name="play-circle" size={30} color={colors.brand.blue} />
            </Pressable>
          ))}
          <Button title="Build my own" variant="secondary" fullWidth onPress={() => setBuilding(true)} style={{ marginTop: spacing.sm }} />
        </>
      )}
    </Sheet>
  );
}

function Stepper({ label, value, onChange }: { label: string; value: string; onChange: (delta: number) => void }) {
  return (
    <View style={styles.stepper}>
      <Text style={styles.name}>{label}</Text>
      <View style={styles.controls}>
        <Pressable haptic="select" onPress={() => onChange(-1)} style={styles.round} accessibilityLabel={`Less ${label}`}><Ionicons name="remove" size={20} color={colors.text.primary} /></Pressable>
        <Text style={styles.value}>{value}</Text>
        <Pressable haptic="select" onPress={() => onChange(1)} style={styles.round} accessibilityLabel={`More ${label}`}><Ionicons name="add" size={20} color={colors.text.primary} /></Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { color: colors.text.secondary, fontSize: fontSize.sm, marginBottom: spacing.lg },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.bg.card, marginBottom: spacing.sm },
  name: { color: colors.text.primary, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  meta: { color: colors.text.secondary, fontSize: fontSize.sm, marginTop: 2 },
  time: { color: colors.text.secondary, fontSize: fontSize.sm },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.md },
  controls: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.bg.elevated, alignItems: 'center', justifyContent: 'center' },
  value: { width: 70, textAlign: 'center', color: colors.text.primary, fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  total: { color: colors.text.secondary, fontSize: fontSize.sm, textAlign: 'center', marginVertical: spacing.lg },
});
