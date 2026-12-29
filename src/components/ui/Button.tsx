import React from 'react';
import { Text, StyleSheet, ViewStyle, TextStyle, ActivityIndicator } from 'react-native';
import { Pressable } from './Pressable';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radius, spacing, fontSize, fontWeight } from '../../lib/theme';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
  fullWidth?: boolean;
}

export function Button({
  title, onPress, variant = 'primary', size = 'md',
  disabled, loading, icon, style, fullWidth,
}: ButtonProps) {
  const isGradient = variant === 'primary';

  const inner = (
    <>
      {loading ? (
        <ActivityIndicator size="small" color={variant === 'primary' ? colors.text.inverse : colors.text.primary} />
      ) : (
        <>
          {icon}
          <Text style={[
            styles.text,
            sizeStyles[size].text,
            variantTextStyles[variant],
            icon ? { marginLeft: spacing.sm } : undefined,
          ]}>
            {title}
          </Text>
        </>
      )}
    </>
  );

  if (isGradient && !disabled) {
    return (
      <Pressable
        onPress={onPress}
        haptic="medium"
        disabled={disabled || loading}
        style={[fullWidth && styles.fullWidth, style]}
      >
                  <LinearGradient
            colors={[colors.accent.green, colors.accent.greenDark]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[
              styles.base,
              sizeStyles[size].button,
            ]}
          >
            {inner}
          </LinearGradient>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
        haptic={variant === 'danger' ? 'warning' : 'medium'}
      disabled={disabled || loading}
      style={[
        styles.base,
        sizeStyles[size].button,
        variantStyles[variant],
        disabled && styles.disabled,
        fullWidth && styles.fullWidth,
        style,
      ]}
    >
      {inner}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },
  disabled: { opacity: 0.4 },
  fullWidth: { width: '100%' },
  text: { fontWeight: fontWeight.semibold },
});

const sizeStyles: Record<string, { button: ViewStyle; text: TextStyle }> = {
  sm: { button: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md }, text: { fontSize: fontSize.sm } },
  md: { button: { paddingVertical: spacing.md, paddingHorizontal: spacing.xl }, text: { fontSize: fontSize.md } },
  lg: { button: { paddingVertical: spacing.lg, paddingHorizontal: spacing.xxl }, text: { fontSize: fontSize.lg } },
};

const variantStyles: Record<string, ViewStyle> = {
  primary: { backgroundColor: colors.accent.green },
  secondary: { backgroundColor: colors.bg.elevated },
  ghost: { backgroundColor: 'transparent' },
  danger: { backgroundColor: colors.status.errorBg },
  outline: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.border.default },
};

const variantTextStyles: Record<string, TextStyle> = {
  primary: { color: colors.text.inverse },
  secondary: { color: colors.text.primary },
  ghost: { color: colors.accent.green },
  danger: { color: colors.status.error },
  outline: { color: colors.text.primary },
};
