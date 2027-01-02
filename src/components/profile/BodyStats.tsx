import { View, Text, StyleSheet } from 'react-native';
import { useStore } from '../../lib/store';
import { Card, ProgressRing } from '../ui';
import { calcBMI, getBMICategory, calcBMR, calcTDEE } from '../../lib/calculators';
import { colors, spacing, fontSize, fontWeight } from '../../lib/theme';

export function BodyStats() {
  const profile = useStore((s) => s.profile);
  const bmi = profile.currentWeight && profile.height
    ? calcBMI(profile.currentWeight, profile.height)
    : null;
  const bmr = profile.currentWeight && profile.height && profile.age && profile.gender
    ? calcBMR(profile.currentWeight, profile.height, profile.age, profile.gender)
    : null;
  const tdee = bmr && profile.activityLevel ? calcTDEE(bmr, profile.activityLevel) : null;
  if (!bmi && !bmr) return null;

  return (
    <Card style={styles.bodyCard}>
      <Text style={styles.sectionTitle}>Body Stats</Text>
      <View style={styles.bodyStatsRow}>
        {bmi && (
          <View style={styles.bodyStat}>
            <ProgressRing
              progress={Math.min(bmi / 40, 1)}
              size={80}
              strokeWidth={6}
              color={bmi < 25 ? colors.accent.green : bmi < 30 ? colors.status.warning : colors.status.error}
              value={bmi.toString()}
              label="BMI"
            />
            <Text style={styles.bodyStatSub}>{getBMICategory(bmi)}</Text>
          </View>
        )}
        {bmr && (
          <View style={styles.bodyStat}>
            <Text style={styles.bodyStatBig}>{bmr}</Text>
            <Text style={styles.bodyStatLabel}>BMR</Text>
            <Text style={styles.bodyStatSub}>kcal/day</Text>
          </View>
        )}
        {tdee && (
          <View style={styles.bodyStat}>
            <Text style={styles.bodyStatBig}>{tdee}</Text>
            <Text style={styles.bodyStatLabel}>TDEE</Text>
            <Text style={styles.bodyStatSub}>kcal/day</Text>
          </View>
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  bodyCard: { marginBottom: spacing.xxl },
  bodyStatsRow: { flexDirection: 'row', justifyContent: 'space-around', marginTop: spacing.md },
  bodyStat: { alignItems: 'center' },
  bodyStatBig: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, color: colors.accent.green },
  bodyStatLabel: { fontSize: fontSize.sm, color: colors.text.muted, marginTop: 2 },
  bodyStatSub: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
});
