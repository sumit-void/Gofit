import { Text, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable } from '../ui';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';

export function LinkRow({ icon, label, hint, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; hint?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.linkRow}>
      <Ionicons name={icon} size={20} color={colors.accent.greenLight} />
      <Text style={[styles.appLabel, { flex: 1 }]}>{label}</Text>
      {hint && <Text style={styles.appDesc}>{hint}</Text>}
      <Ionicons name="chevron-forward" size={16} color={colors.text.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, minHeight: 56, paddingHorizontal: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.bg.card, marginBottom: spacing.sm },
  appLabel: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  appDesc: { fontSize: fontSize.xs, color: colors.text.secondary, marginTop: 2 },
});
