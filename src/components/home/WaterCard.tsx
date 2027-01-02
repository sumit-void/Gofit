import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStore } from '../../lib/store';
import { Bar, Card, Pressable } from '../ui';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';
import { drink } from '../../lib/drink';

export function WaterCard({ today }: { today: string }) {
  const target = useStore((s) => s.profile.waterTarget);
  const drunk = useStore((s) => s.waterLog[today] ?? 0);

  return (
    <Card style={styles.waterCard}>
      <View style={styles.waterHeader}>
        <View style={styles.row}>
          <Ionicons name="water" size={20} color={colors.brand.blue} />
          <Text style={styles.waterTitle}>Water</Text>
        </View>
        <Text style={styles.waterValue}>
          {(drunk / 1000).toFixed(1)}L
          <Text style={styles.waterTarget}> / {(target / 1000).toFixed(1)}L</Text>
        </Text>
      </View>
      <View style={{ marginBottom: spacing.md }}><Bar progress={drunk / Math.max(1, target)} color={colors.brand.blue} /></View>
      <View style={styles.waterButtons}>
        {[150, 250, 500].map((ml) => (
          <Pressable
            key={ml}
            haptic="medium" onPress={() => drink(ml, today)}
            style={({ pressed }) => [styles.waterBtn, pressed && styles.waterBtnPressed]}
          >
            <Text style={styles.waterBtnText}>+{ml}ml</Text>
          </Pressable>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  waterCard: { marginBottom: spacing.lg },
  waterHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: spacing.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  waterTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  waterValue: { fontSize: fontSize.md, fontWeight: fontWeight.bold, color: colors.brand.blue },
  waterTarget: { color: colors.text.muted, fontWeight: fontWeight.normal },
  waterButtons: { flexDirection: 'row', gap: spacing.sm },
  waterBtn: {
    flex: 1, paddingVertical: spacing.sm,
    backgroundColor: colors.brand.blueBg, borderRadius: radius.sm, alignItems: 'center',
  },
  waterBtnPressed: { opacity: 0.7 },
  waterBtnText: { color: colors.brand.blue, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
});
