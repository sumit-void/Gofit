import { View, Text, StyleSheet, TextInput } from 'react-native';
import { colors, spacing, fontSize, radius } from '../../lib/theme';

export function InputField({ label, value, onChange, numeric }: {
  label: string; value: string; onChange: (v: string) => void; numeric?: boolean;
}) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        style={styles.textInput}
        value={value}
        onChangeText={onChange}
        keyboardType={numeric ? 'decimal-pad' : 'default'}
        placeholderTextColor={colors.text.muted}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  inputGroup: { marginBottom: spacing.md },
  inputLabel: { fontSize: fontSize.sm, color: colors.text.muted, marginBottom: spacing.xs },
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
});
