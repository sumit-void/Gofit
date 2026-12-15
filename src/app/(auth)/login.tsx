import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useStore } from '../../lib/store';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';

export default function LoginScreen() {
  const login = useStore((s) => s.login);

  const handleLogin = (mode: 'guest' | 'google') => {
    login(mode);
    router.replace('/(tabs)');
  };

  return (
    <LinearGradient
      colors={['#09090B', '#0F1A12', '#09090B']}
      style={styles.container}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <View style={styles.content}>
        <View style={styles.logoSection}>
          <LinearGradient
            colors={[colors.accent.green, colors.accent.greenDark]}
            style={styles.logoCircle}
          >
            <Ionicons name="fitness" size={48} color="#fff" />
          </LinearGradient>
          <Text style={styles.appName}>GoFit</Text>
          <Text style={styles.tagline}>Your Complete Fitness Companion</Text>
        </View>

        <View style={styles.features}>
          {[
            { icon: 'barbell' as const, text: 'Track gym workouts & PRs' },
            { icon: 'footsteps' as const, text: 'GPS run tracking with pace' },
            { icon: 'nutrition' as const, text: 'Nutrition & macro tracking' },
            { icon: 'barcode' as const, text: 'Barcode food scanner' },
          ].map((f, i) => (
            <View key={i} style={styles.featureRow}>
              <View style={styles.featureIcon}>
                <Ionicons name={f.icon} size={18} color={colors.accent.green} />
              </View>
              <Text style={styles.featureText}>{f.text}</Text>
            </View>
          ))}
        </View>

        <View style={styles.buttons}>
          <Pressable
            onPress={() => handleLogin('google')}
            style={({ pressed }) => [styles.googleBtn, pressed && styles.pressed]}
          >
            <Ionicons name="logo-google" size={20} color="#fff" />
            <Text style={styles.googleText}>Continue with Google</Text>
          </Pressable>

          <Pressable
            onPress={() => handleLogin('guest')}
            style={({ pressed }) => [styles.guestBtn, pressed && styles.pressed]}
          >
            <LinearGradient
              colors={[colors.accent.green, colors.accent.greenDark]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.guestGradient}
            >
              <Ionicons name="flash" size={20} color={colors.text.inverse} />
              <Text style={styles.guestText}>Quick Start as Guest</Text>
            </LinearGradient>
          </Pressable>
        </View>

        <Text style={styles.disclaimer}>
          Free forever. Your data stays on your device.
        </Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xxl,
  },
  logoSection: { alignItems: 'center', marginBottom: spacing.huge },
  logoCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  appName: {
    fontSize: fontSize.display,
    fontWeight: fontWeight.black,
    color: colors.text.primary,
    letterSpacing: -1,
  },
  tagline: {
    fontSize: fontSize.md,
    color: colors.text.muted,
    marginTop: spacing.xs,
  },
  features: {
    width: '100%',
    maxWidth: 320,
    marginBottom: spacing.huge,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  featureIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.accent.greenBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  featureText: {
    fontSize: fontSize.md,
    color: colors.text.secondary,
  },
  buttons: {
    width: '100%',
    maxWidth: 320,
    gap: spacing.md,
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg.card,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.default,
    gap: spacing.sm,
  },
  googleText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.text.primary,
  },
  guestBtn: { borderRadius: radius.md, overflow: 'hidden' },
  guestGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    gap: spacing.sm,
  },
  guestText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.text.inverse,
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  disclaimer: {
    fontSize: fontSize.xs,
    color: colors.text.muted,
    marginTop: spacing.xxl,
    textAlign: 'center',
  },
});
