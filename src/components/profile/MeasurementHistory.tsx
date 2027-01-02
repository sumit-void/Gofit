import { View, Text, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStore } from '../../lib/store';
import { Card, Pressable } from '../ui';
import { relativeDay } from '../../lib/dates';
import { confirm } from '../../lib/feedback';
import { colors, spacing, fontSize, fontWeight } from '../../lib/theme';

export function MeasurementHistory() {
  const measurements = useStore((s) => s.measurements);
  const deleteMeasurement = useStore((s) => s.deleteMeasurement);
  const latest = (key: 'chest' | 'waist' | 'hips' | 'biceps' | 'thighs' | 'bodyFat') => measurements.find((m) => m[key])?.[key];
  const body = [
    { label: 'Chest', value: latest('chest'), unit: 'cm', icon: 'body', color: colors.brand.blue },
    { label: 'Waist', value: latest('waist'), unit: 'cm', icon: 'resize', color: '#8B5CF6' },
    { label: 'Hips', value: latest('hips'), unit: 'cm', icon: 'ellipse', color: colors.accent.green },
    { label: 'Biceps', value: latest('biceps'), unit: 'cm', icon: 'fitness', color: colors.status.warning },
    { label: 'Thighs', value: latest('thighs'), unit: 'cm', icon: 'walk', color: '#06B6D4' },
    { label: 'Body Fat', value: latest('bodyFat'), unit: '%', icon: 'analytics', color: colors.status.error },
  ].filter((m) => m.value);
  const weights = measurements.filter((m) => m.weight);

  return (
    <>
      {/* Body Measurements */}
      {body.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Body Measurements</Text>
          <Card style={styles.measureCard}>
            <View style={styles.measureGrid}>
              {body.map((m) => (
                <View key={m.label} style={styles.measureItem}>
                  <View style={[styles.measureIconWrap, { backgroundColor: m.color + '20' }]}>
                    <Ionicons name={m.icon as keyof typeof Ionicons.glyphMap} size={16} color={m.color} />
                  </View>
                  <Text style={styles.measureValue}>{m.value}{m.unit}</Text>
                  <Text style={styles.measureLabel}>{m.label}</Text>
                </View>
              ))}
            </View>
          </Card>
        </>
      )}

      {/* Weight History */}
      {weights.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Weight History</Text>
          {weights.slice(0, 5).map((m) => (
            <Card key={m.id} style={styles.weightCard}>
              <View style={styles.weightRow}>
                <Text style={styles.weightDate}>{relativeDay(m.date)}</Text>
                <View style={styles.weightRight}>
                  <Text style={styles.weightValue}>{m.weight} kg</Text>
                  <Pressable
                    accessibilityLabel="Delete entry" haptic="none"
                    onPress={() => confirm('Delete this entry?', `${m.weight} kg, ${relativeDay(m.date)}`, 'Delete', () => deleteMeasurement(m.id))}
                  >
                    <Ionicons name="trash-outline" size={16} color={colors.text.muted} />
                  </Pressable>
                </View>
              </View>
            </Card>
          ))}
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  weightCard: { marginBottom: spacing.sm },
  weightRow: { flexDirection: 'row', justifyContent: 'space-between' },
  weightDate: { fontSize: fontSize.sm, color: colors.text.muted },
  weightValue: { fontSize: fontSize.md, fontWeight: fontWeight.bold, color: colors.text.primary },
  weightRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  measureCard: { marginBottom: spacing.lg },
  measureGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
  },
  measureItem: {
    width: '33.33%', alignItems: 'center',
    paddingVertical: spacing.md,
  },
  measureIconWrap: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xs,
  },
  measureValue: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.text.primary },
  measureLabel: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
});
