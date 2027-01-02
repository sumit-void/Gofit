import { useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useStore } from '../../lib/store';
import { Card, Pressable, Sheet } from '../ui';
import { WaterEntry } from '../../lib/types';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';
import { parseNum } from '../../lib/calculators';
import { drink } from '../../lib/drink';
import { format } from 'date-fns/format';

export function WaterIntake({ day }: { day: string }) {
  const target = useStore((s) => s.profile.waterTarget);
  const drunk = useStore((s) => s.waterLog[day] ?? 0);
  const entries = useStore((s) => s.waterEntries[day]) ?? [];
  const [open, setOpen] = useState(false);
  const waterPct = target > 0 ? Math.min(drunk / target, 1) : 0;

  return (
    <>
      <Card style={styles.waterCard}>
        <Pressable onPress={() => setOpen(true)} style={styles.waterHeader}>
          <View style={styles.waterLeft}>
            <View style={styles.waterIconWrap}>
              <Ionicons name="water" size={18} color={colors.brand.blue} />
            </View>
            <View>
              <Text style={styles.waterTitle}>Water Intake</Text>
              <Text style={styles.waterSub}>{(drunk / 1000).toFixed(1)}L / {(target / 1000).toFixed(1)}L</Text>
            </View>
          </View>
          <Text style={styles.waterPct}>{Math.round(waterPct * 100)}%</Text>
        </Pressable>
        <WaterBar progress={waterPct} />
        <WaterButtons day={day} />
        {entries.length > 0 && (
          <View style={styles.waterHistory}>
            {entries.slice(-4).reverse().map((e) => (
              <WaterRow key={e.id} entry={e} day={day} />
            ))}
          </View>
        )}
      </Card>
      <WaterSheet day={day} visible={open} onClose={() => setOpen(false)} />
    </>
  );
}

function WaterSheet({ day, visible, onClose }: { day: string; visible: boolean; onClose: () => void }) {
  const target = useStore((s) => s.profile.waterTarget);
  const drunk = useStore((s) => s.waterLog[day] ?? 0);
  const entries = useStore((s) => s.waterEntries[day]) ?? [];
  const [customWater, setCustomWater] = useState('');
  const waterPct = target > 0 ? Math.min(drunk / target, 1) : 0;

  return (
    <Sheet visible={visible} onClose={onClose} title="Water intake">
      <View style={{ alignItems: 'center', marginBottom: spacing.lg }}>
        <Text style={{ fontSize: fontSize.xxxl, fontWeight: fontWeight.bold, color: colors.brand.blue }}>
          {(drunk / 1000).toFixed(1)}L
        </Text>
        <Text style={{ fontSize: fontSize.sm, color: colors.text.muted }}>
          of {(target / 1000).toFixed(1)}L daily goal ({Math.round(waterPct * 100)}%)
        </Text>
        <View style={{ width: '100%', marginTop: spacing.md }}><WaterBar progress={waterPct} /></View>
      </View>
      <Text style={{ fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.text.secondary, marginBottom: spacing.sm }}>
        Quick Add
      </Text>
      <WaterButtons day={day} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg }}>
        <TextInput
          style={[styles.textInput, { flex: 1 }]}
          value={customWater}
          onChangeText={setCustomWater}
          placeholder="Custom amount (ml)"
          placeholderTextColor={colors.text.muted}
          keyboardType="numeric"
        />
        <Pressable
          onPress={() => {
            const ml = Math.round(parseNum(customWater));
            if (ml > 0) { drink(ml, day); setCustomWater(''); }
          }}
          style={{ backgroundColor: colors.brand.blue, borderRadius: radius.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg }}
        >
          <Text style={{ color: '#fff', fontWeight: fontWeight.bold }}>Add</Text>
        </Pressable>
      </View>
      {entries.length > 0 && (
        <>
          <Text style={{ fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.text.secondary, marginTop: spacing.xl, marginBottom: spacing.sm }}>
            Log
          </Text>
          {entries.slice().reverse().map((e) => (
            <WaterRow key={e.id} entry={e} day={day} />
          ))}
        </>
      )}
    </Sheet>
  );
}

function WaterBar({ progress }: { progress: number }) {
  return (
    <View style={styles.waterTrack}>
      <LinearGradient
        colors={progress >= 1 ? [colors.accent.green, colors.accent.greenDark] : [colors.brand.blue, '#1D4ED8']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
        style={[styles.waterFill, { width: `${progress * 100}%` }]}
      />
    </View>
  );
}

function WaterButtons({ day }: { day: string }) {
  return (
    <View style={styles.waterBtnRow}>
      {[150, 250, 500, 750].map((ml) => (
        <Pressable key={ml} onPress={() => drink(ml, day)} haptic="medium" style={({ pressed }) => [styles.waterQuickBtn, pressed && { opacity: 0.7 }]}>
          <Ionicons name="water-outline" size={14} color={colors.brand.blue} />
          <Text style={styles.waterQuickText}>{ml}ml</Text>
        </Pressable>
      ))}
    </View>
  );
}

function WaterRow({ entry: e, day }: { entry: WaterEntry; day: string }) {
  return (
    <View style={styles.waterEntryRow}>
      <Text style={styles.waterEntryTime}>{format(new Date(e.time), 'h:mm a')}</Text>
      <Text style={styles.waterEntryAmt}>{e.amount}ml</Text>
      <Pressable accessibilityLabel={`Remove ${e.amount} ml`} onPress={() => useStore.getState().removeWaterEntry(day, e.id)}>
        <Ionicons name="close-circle-outline" size={16} color={colors.text.muted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  textInput: {
    backgroundColor: colors.bg.card,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    fontSize: fontSize.md,
    color: colors.text.primary,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  waterCard: { marginBottom: spacing.md, marginTop: spacing.md },
  waterHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  waterLeft: { flexDirection: 'row', alignItems: 'center' },
  waterIconWrap: {
    width: 36, height: 36, borderRadius: radius.sm,
    backgroundColor: colors.brand.blueBg, alignItems: 'center', justifyContent: 'center',
    marginRight: spacing.md,
  },
  waterTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  waterSub: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  waterPct: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.brand.blue },
  waterTrack: { height: 8, backgroundColor: colors.bg.elevated, borderRadius: radius.full, overflow: 'hidden', marginBottom: spacing.md },
  waterFill: { height: '100%', borderRadius: radius.full },
  waterBtnRow: { flexDirection: 'row', gap: spacing.sm },
  waterQuickBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.brand.blueBg, borderRadius: radius.sm, paddingVertical: 8, gap: 4,
  },
  waterQuickText: { color: colors.brand.blue, fontSize: fontSize.xs, fontWeight: fontWeight.semibold },
  waterHistory: { marginTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border.subtle, paddingTop: spacing.sm },
  waterEntryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  waterEntryTime: { fontSize: fontSize.xs, color: colors.text.muted, flex: 1 },
  waterEntryAmt: { fontSize: fontSize.sm, color: colors.brand.blue, fontWeight: fontWeight.medium, marginRight: spacing.sm },
});
