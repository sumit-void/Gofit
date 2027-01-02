import { StyleSheet, Text, View } from 'react-native';
import { Card } from '../ui';
import { shiftDay, useToday, weekStartKey } from '../../lib/dates';
import { colors, fontSize, fontWeight, spacing } from '../../lib/theme';
import { RunSession } from '../../lib/types';

export function TrainingCalendar({ runs }: { runs: RunSession[] }) {
  const today = useToday();
  const first = shiftDay(weekStartKey(today), -21);
  const byDay = new Map<string, number>();
  runs.forEach((r) => byDay.set(r.date, (byDay.get(r.date) ?? 0) + r.distance));
  const days = Array.from({ length: 28 }, (_, i) => {
    const key = shiftDay(first, i);
    return { key, distance: byDay.get(key) ?? 0 };
  });

  const maxDist = Math.max(...days.map((d) => d.distance), 1);
  const dayNames = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  return (
    <Card style={styles.calendarCard}>
      <View style={styles.calDayLabels}>
        {dayNames.map((d, i) => (
          <Text key={i} style={styles.calDayLabel}>{d}</Text>
        ))}
      </View>
      <View style={styles.calGrid}>
        {days.map((day, i) => {
          const intensity = day.distance / maxDist;
          const isToday = day.key === today;
          return (
            <View
              key={day.key}
              style={[
                styles.calCell,
                day.key > today && { opacity: 0.35 },
                day.distance > 0 && { backgroundColor: `rgba(59,130,246,${0.2 + intensity * 0.8})` },
                isToday && styles.calCellToday,
              ]}
            />
          );
        })}
      </View>
      <View style={styles.calLegend}>
        <Text style={styles.calLegendText}>Less</Text>
        {[0.2, 0.4, 0.6, 0.8, 1].map((o) => (
          <View key={o} style={[styles.calLegendDot, { backgroundColor: `rgba(59,130,246,${o})` }]} />
        ))}
        <Text style={styles.calLegendText}>More</Text>
      </View>
    </Card>
  );
}

export function WeekStat({ value, unit, label }: { value: string; unit: string; label: string }) {
  return (
    <View style={styles.weekStat}>
      <Text style={styles.weekValue}>{value}</Text>
      <Text style={styles.weekUnit}>{unit}</Text>
      <Text style={styles.weekLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  weekStat: { flex: 1, alignItems: 'center' },
  weekValue: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, color: colors.text.primary },
  weekUnit: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  weekLabel: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: spacing.xs },
  calendarCard: { marginBottom: spacing.xl, padding: spacing.md },
  calDayLabels: { flexDirection: 'row', marginBottom: spacing.xs },
  calDayLabel: { flex: 1, textAlign: 'center', fontSize: 9, color: colors.text.muted },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calCell: {
    width: `${100 / 7 - 1}%`, height: 20,
    backgroundColor: colors.bg.elevated, borderRadius: 3, margin: '0.5%',
  },
  calCellToday: { borderWidth: 1, borderColor: colors.brand.blue },
  calLegend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: spacing.sm, gap: 3 },
  calLegendText: { fontSize: 8, color: colors.text.muted },
  calLegendDot: { width: 10, height: 10, borderRadius: 2 },
});
