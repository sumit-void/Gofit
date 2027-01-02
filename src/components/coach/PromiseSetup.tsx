import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Button, Pressable, Sheet } from '../ui';
import { dayKey } from '../../lib/dates';
import { toast } from '../../lib/feedback';
import { haptics } from '../../lib/haptics';
import { allowNotifications } from '../../lib/reminders';
import { clockText } from '../../lib/schedule';
import { useStore } from '../../lib/store';
import { useDiscipline } from '../../lib/useCoach';
import { Commitment } from '../../lib/types';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';

const DAYS: [number, string][] = [[1, 'M'], [2, 'T'], [3, 'W'], [4, 'T'], [5, 'F'], [6, 'S'], [0, 'S']];
const NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SUGGESTED: Record<number, number[]> = { 2: [2, 6], 3: [1, 3, 6], 4: [1, 2, 4, 6], 5: [1, 2, 3, 5, 6] };
const WHYS = ['Feel proud of myself', 'More energy every day', 'Be fit for my family', 'Get strong', 'Finish my first 10K'];

export function PromiseSetup({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const profile = useStore((s) => s.profile);
  const updateProfile = useStore((s) => s.updateProfile);
  const old = profile.commitment;
  const d = useDiscipline();
  const [days, setDays] = useState<number[]>([]);
  const [minute, setMinute] = useState(18 * 60 + 30);
  const [why, setWhy] = useState('');
  const [style, setStyle] = useState<Commitment['style']>('kind');

  useEffect(() => {
    if (!visible) return;
    setDays(old?.days ?? SUGGESTED[profile.trainingDays ?? 3] ?? [1, 3, 6]);
    setMinute(old?.minute ?? 18 * 60 + 30);
    setWhy(old?.why ?? '');
    setStyle(old?.style ?? 'kind');
  }, [visible]);

  const toggle = (d: number) => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d]);
  const shift = (by: number) => setMinute((minute + by + 1440) % 1440);

  const save = async () => {
    if (!days.length) { haptics.error(); toast('Pick at least one day'); return; }
    // Changing the days starts a fresh count, so an old plan can't create missed days in the new one.
    const sameDays = old && [...old.days].sort().join() === [...days].sort().join();
    updateProfile({
      trainingDays: days.length,
      commitment: { ...(sameDays && (d?.missesInARow ?? 0) < 3 ? old : { since: dayKey() }), days, minute, why: why.trim() || undefined, style },
    });
    haptics.celebrate();
    onClose();
    if (await allowNotifications()) toast('Promise made. I\'ll hold you to it.');
    else toast('Promise made. Allow notifications so I can remind you.');
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Make a promise to yourself">
      <Text style={styles.label}>I will train on</Text>
      <View style={styles.days}>
        {DAYS.map(([d, letter]) => (
          <Pressable key={d} haptic="select" onPress={() => toggle(d)} accessibilityLabel={NAMES[d]} accessibilityState={{ selected: days.includes(d) }} style={[styles.day, days.includes(d) && styles.dayOn]}>
            <Text style={[styles.dayText, days.includes(d) && { color: colors.text.inverse }]}>{letter}</Text>
          </Pressable>
        ))}
      </View>
      {days.length > 5 && <Text style={styles.warn}>Leave at least one or two days to rest. That's when you get fitter.</Text>}

      <Text style={styles.label}>at</Text>
      <View style={styles.time}>
        <Pressable haptic="select" onPress={() => shift(-30)} style={styles.round} accessibilityLabel="Earlier"><Ionicons name="remove" size={22} color={colors.text.primary} /></Pressable>
        <Text style={styles.clock}>{clockText(minute)}</Text>
        <Pressable haptic="select" onPress={() => shift(30)} style={styles.round} accessibilityLabel="Later"><Ionicons name="add" size={22} color={colors.text.primary} /></Pressable>
      </View>

      <Text style={styles.label}>because</Text>
      <TextInput
        style={styles.input} value={why} onChangeText={setWhy} maxLength={80} placeholder="My reason, in my own words"
        placeholderTextColor={colors.text.muted}
      />
      <View style={styles.whys}>
        {WHYS.map((w) => <Pressable key={w} haptic="select" onPress={() => setWhy(w)} style={styles.why}><Text style={styles.whyText}>{w}</Text></Pressable>)}
      </View>

      <Text style={styles.label}>Talk to me like a</Text>
      {([['kind', 'Friend', 'Not feeling it? Ten minutes counts.'], ['strict', 'Tough coach', 'You gave your word. Shoes on.']] as const).map(([key, name, line]) => (
        <Pressable key={key} onPress={() => setStyle(key)} style={[styles.style, style === key && styles.styleOn]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.styleName}>{name}</Text>
            <Text style={styles.styleLine}>“{line}”</Text>
          </View>
          {style === key && <Ionicons name="checkmark-circle" size={22} color={colors.accent.green} />}
        </Pressable>
      ))}
      <Button title="I promise" size="lg" onPress={save} fullWidth style={{ marginTop: spacing.lg }} />
      {old && (
        <Button title="Remove my promise" variant="ghost" onPress={() => { updateProfile({ commitment: undefined }); onClose(); toast('Promise removed'); }} style={{ marginTop: spacing.sm }} />
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.text.secondary, fontSize: fontSize.md, marginTop: spacing.lg, marginBottom: spacing.md },
  days: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.bg.elevated, alignItems: 'center', justifyContent: 'center' },
  dayOn: { backgroundColor: colors.accent.green },
  dayText: { color: colors.text.primary, fontSize: fontSize.md, fontWeight: fontWeight.bold },
  warn: { color: colors.status.warning, fontSize: fontSize.sm, marginTop: spacing.md },
  time: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  round: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.bg.elevated, alignItems: 'center', justifyContent: 'center' },
  clock: { color: colors.text.primary, fontSize: 34, fontWeight: fontWeight.bold, fontVariant: ['tabular-nums'] },
  input: { backgroundColor: colors.bg.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border.default, padding: spacing.lg, fontSize: fontSize.md, color: colors.text.primary },
  whys: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  why: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.full, backgroundColor: colors.bg.card },
  whyText: { color: colors.text.secondary, fontSize: fontSize.sm },
  style: { flexDirection: 'row', alignItems: 'center', padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.bg.card, backgroundColor: colors.bg.card, marginBottom: spacing.sm },
  styleOn: { borderColor: colors.accent.green },
  styleName: { color: colors.text.primary, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  styleLine: { color: colors.text.secondary, fontSize: fontSize.sm, marginTop: 2 },
});
