import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Pressable } from './Pressable';
import { formatDuration } from '../../lib/calculators';
import { native } from '../../native';
import { haptics } from '../../lib/haptics';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';

export function RestTimer({ endsAt, total, onChange, onDone }: {
  endsAt: number; total: number; onChange: (endsAt: number) => void; onDone: () => void;
}) {
  const [now, setNow] = useState(Date.now());
  const lastBeep = useRef(0);
  const left = Math.max(0, Math.ceil((endsAt - now) / 1000));

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    // On Android the workout service buzzes, so it also works with the screen off.
    if (left === 0) { if (!native) haptics.restDone(); onDone(); return; }
    if (left <= 3 && lastBeep.current !== left) { lastBeep.current = left; haptics.countdownTick(); }
  }, [left]);

  return (
    <View style={styles.bar}>
      <View style={[styles.fill, { width: `${Math.min(100, (left / total) * 100)}%` }]} />
      <View style={styles.row}>
        <Text style={styles.label}>Rest</Text>
        <Text style={styles.time}>{formatDuration(left)}</Text>
        {[-15, 15].map((d) => (
          <Pressable key={d} onPress={() => onChange(endsAt + d * 1000)} style={styles.btn}>
            <Text style={styles.btnText}>{d > 0 ? '+' : ''}{d}</Text>
          </Pressable>
        ))}
        <Pressable onPress={onDone} style={[styles.btn, styles.skip]}><Text style={styles.btnText}>Skip</Text></Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    margin: spacing.md, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.bg.elevated,
    borderWidth: 1, borderColor: colors.border.default,
  },
  fill: { position: 'absolute', top: 0, bottom: 0, left: 0, backgroundColor: 'rgba(34,197,94,0.22)' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
  label: { color: colors.text.secondary, fontSize: fontSize.sm },
  time: { flex: 1, color: colors.text.primary, fontSize: fontSize.xxl, fontWeight: fontWeight.bold, fontVariant: ['tabular-nums'] },
  btn: { minWidth: 46, height: 38, paddingHorizontal: spacing.sm, borderRadius: radius.sm, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  skip: { backgroundColor: colors.accent.greenDark },
  btnText: { color: '#fff', fontSize: fontSize.sm, fontWeight: fontWeight.bold },
});
