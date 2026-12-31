import React, { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../../components/ui';
import { parseNum } from '../../lib/calculators';
import { cloudSupported, signIn, useCloud } from '../../lib/cloud';
import { toast } from '../../lib/feedback';
import { useStore } from '../../lib/store';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const login = useStore((s) => s.login);
  const profile = useStore((s) => s.profile);
  const updateProfile = useStore((s) => s.updateProfile);
  const cloud = useCloud();
  const [name, setName] = useState(profile.name === 'Athlete' ? '' : profile.name);
  const [weight, setWeight] = useState(profile.currentWeight?.toString() ?? '');

  const start = () => {
    updateProfile({ name: name.trim() || 'Athlete', currentWeight: parseNum(weight) || undefined });
    login();
    router.replace('/(tabs)');
  };

  const restore = async () => {
    const { ok, restored } = await signIn();
    if (!ok) return;
    if (!restored) { toast('No backup in this account yet. Tap Get started.'); return; }
    login();
    toast('Welcome back. Your data is here.');
    router.replace('/(tabs)');
  };

  return (
    <LinearGradient colors={['#0F2A19', colors.bg.primary, colors.bg.primary]} style={styles.root}>
      <KeyboardAvoidingView behavior="padding" style={styles.root}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.huge, paddingBottom: insets.bottom + spacing.xxl }]}
        >
          <LinearGradient colors={[colors.accent.green, colors.accent.greenDark]} style={styles.logo}>
            <Ionicons name="fitness" size={36} color="#fff" />
          </LinearGradient>
          <Text style={styles.title}>Welcome to GoFit</Text>
          <Text style={styles.sub}>Runs, workouts and food in one place. No account needed.</Text>

          <Text style={styles.label}>What should we call you?</Text>
          <TextInput
            style={styles.input} value={name} onChangeText={setName} placeholder="Your first name"
            placeholderTextColor={colors.text.muted} autoCapitalize="words" returnKeyType="next"
          />
          <Text style={styles.label}>Your weight in kg (optional)</Text>
          <TextInput
            style={styles.input} value={weight} onChangeText={setWeight} placeholder="70"
            placeholderTextColor={colors.text.muted} keyboardType="decimal-pad"
          />
          <Text style={styles.hint}>Used to work out calories burned.</Text>

          <View style={{ flex: 1, minHeight: spacing.xxxl }} />
          <Button title="Get started" size="lg" onPress={start} fullWidth />
          {cloudSupported && (
            <Button title="I already use GoFit, sign in with Google" variant="ghost" loading={cloud.status === 'syncing'} onPress={restore} fullWidth style={{ marginTop: spacing.sm }} />
          )}
          {cloud.error && <Text style={styles.error}>{cloud.error}</Text>}
          <Text style={styles.privacy}>Your workouts, runs and meals are stored on this phone.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: spacing.xxl },
  logo: { width: 68, height: 68, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xl },
  title: { fontSize: fontSize.xxxl, fontWeight: fontWeight.black, color: colors.text.primary },
  sub: { fontSize: fontSize.md, lineHeight: 22, color: colors.text.secondary, marginTop: spacing.sm, marginBottom: spacing.lg },
  label: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.text.secondary, marginTop: spacing.xl, marginBottom: spacing.sm },
  input: {
    backgroundColor: colors.bg.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border.default,
    padding: spacing.lg, fontSize: fontSize.lg, color: colors.text.primary,
  },
  hint: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: spacing.sm },
  error: { fontSize: fontSize.sm, color: colors.status.warning, textAlign: 'center', marginTop: spacing.sm },
  privacy: { fontSize: fontSize.xs, color: colors.text.muted, textAlign: 'center', marginTop: spacing.lg },
});
