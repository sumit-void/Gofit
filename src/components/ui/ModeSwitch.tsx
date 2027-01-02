import React from 'react';
import { StyleSheet, Text } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable } from './Pressable';
import { useStore } from '../../lib/store';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';

/** The one-tap door between the simple and the full version of a screen. */
export function ModeSwitch({ more, less }: { more: string; less: string }) {
  const advanced = useStore((s) => s.runSettings.advanced);
  const update = useStore((s) => s.updateRunSettings);
  return (
    <Pressable haptic="medium" onPress={() => update({ advanced: !advanced })} style={styles.btn}>
      <Ionicons name={advanced ? 'remove-circle-outline' : 'options-outline'} size={18} color={colors.text.secondary} />
      <Text style={styles.text}>{advanced ? less : more}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, height: 48,
    borderRadius: radius.md, borderWidth: 1, borderColor: colors.border.subtle, marginBottom: spacing.xl,
  },
  text: { color: colors.text.secondary, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
});
