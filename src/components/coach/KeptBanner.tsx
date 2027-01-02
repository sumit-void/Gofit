import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useToday } from '../../lib/dates';
import { coachWords } from '../../lib/discipline';
import { useStore } from '../../lib/store';
import { useDiscipline } from '../../lib/useCoach';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';

/** Shown right after a session, when the effort is freshest. */
export function KeptBanner() {
  const today = useToday();
  const profile = useStore((s) => s.profile);
  const d = useDiscipline();
  if (!profile.commitment || d?.today !== 'kept') return null;
  const words = coachWords(profile.commitment, d, profile.name.split(' ')[0], today, 0);
  return (
    <View style={styles.box}>
      <Ionicons name="shield-checkmark" size={24} color={colors.accent.greenLight} />
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>{words.title}</Text>
        <Text style={styles.body}>{words.body}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.accent.greenBg, marginBottom: spacing.lg },
  title: { color: colors.text.primary, fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  body: { color: colors.text.secondary, fontSize: fontSize.sm, lineHeight: 19, marginTop: 2 },
});
