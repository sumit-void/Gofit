import React from 'react';
import { StyleSheet, Text } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, Sheet } from '../ui';
import { shiftDay, useToday } from '../../lib/dates';
import { toast } from '../../lib/feedback';
import { useStore } from '../../lib/store';
import { updateCommitment } from '../../lib/useCoach';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';

export function CantToday({ visible, onClose, onShort }: { visible: boolean; onClose: () => void; onShort: () => void }) {
  const today = useToday();
  const c = useStore((s) => s.profile.commitment);
  if (!c) return null;
  const alreadyMoved = Object.values(c.moved ?? {}).includes(today);
  const pause = (days: number, says: string) => {
    updateCommitment({ pausedFrom: today, pausedUntil: shiftDay(today, days) });
    onClose();
    toast(says);
  };
  const options = [
    { icon: 'timer' as const, title: 'Do just ten minutes', hint: 'It counts in full', run: () => { onClose(); onShort(); } },
    ...(alreadyMoved ? [] : [{
      icon: 'arrow-forward-circle' as const, title: 'Move it to tomorrow', hint: 'Once per session',
      run: () => { updateCommitment({ moved: { ...c.moved, [today]: shiftDay(today, 1) } }); onClose(); toast('Moved to tomorrow. See you then.'); },
    }]),
    { icon: 'medkit' as const, title: 'I\'m ill or hurt', hint: 'Three days off, nothing counts against you', run: () => pause(3, 'Rest up. Your row is safe.') },
    { icon: 'airplane' as const, title: 'I\'m away this week', hint: 'Seven days off', run: () => pause(7, 'Enjoy it. I\'ll be here.') },
  ];
  return (
    <Sheet visible={visible} onClose={onClose} title="What's going on?">
      {options.map((o) => (
        <Pressable key={o.title} onPress={o.run} style={styles.row}>
          <Ionicons name={o.icon} size={24} color={colors.accent.greenLight} />
          <Text style={{ flex: 1 }}>
            <Text style={styles.title}>{o.title}{'\n'}</Text>
            <Text style={styles.hint}>{o.hint}</Text>
          </Text>
        </Pressable>
      ))}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.bg.card, marginBottom: spacing.sm },
  title: { color: colors.text.primary, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  hint: { color: colors.text.secondary, fontSize: fontSize.sm },
});
