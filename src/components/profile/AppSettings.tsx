import { useState } from 'react';
import { View, Text, StyleSheet, Switch, Platform } from 'react-native';
import { router } from 'expo-router';
import { useStore } from '../../lib/store';
import { Card, Pressable, Sheet } from '../ui';
import { native } from '../../native';
import { IslandSettings } from './IslandSettings';
import { ReminderSettings } from './ReminderSettings';
import { haptics } from '../../lib/haptics';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';
import { LinkRow } from './LinkRow';

export function AppSettings() {
  const settings = useStore((s) => s.runSettings);
  const updateSettings = useStore((s) => s.updateRunSettings);
  const prefs = useStore((s) => s.prefs);
  const updatePrefs = useStore((s) => s.updatePrefs);
  const [showReminders, setShowReminders] = useState(false);
  const [showIsland, setShowIsland] = useState(false);

  return (
    <>
      <Text style={styles.sectionTitle}>App</Text>
      <Card style={styles.appCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.appLabel}>Vibration</Text>
          <Text style={styles.appDesc}>Feel taps, splits, timers and records</Text>
        </View>
        <Switch
          value={settings.haptics} accessibilityLabel="Vibration"
          onValueChange={(v) => { updateSettings({ haptics: v }); if (v) haptics.celebrate(); }}
          trackColor={{ false: colors.bg.elevated, true: colors.accent.green }} thumbColor="#fff"
        />
      </Card>

      <Card style={{ ...styles.appCard, marginTop: spacing.md }}>
        <View style={{ flex: 1 }}>
          <Text style={styles.appLabel}>Advanced mode</Text>
          <Text style={styles.appDesc}>Show every stat, chart and option in the app</Text>
        </View>
        <Switch
          value={settings.advanced} accessibilityLabel="Advanced mode"
          onValueChange={(v) => { haptics.select(); updateSettings({ advanced: v }); }}
          trackColor={{ false: colors.bg.elevated, true: colors.accent.green }} thumbColor="#fff"
        />
      </Card>

      <View style={{ marginTop: spacing.md }}>
        <LinkRow icon="walk" label="Steps" hint={prefs.steps ? 'Counting all day' : 'Off'} onPress={() => router.push('/steps')} />
        <LinkRow icon="trending-up" label="Progress charts" onPress={() => router.push('/progress')} />
        <LinkRow icon="notifications" label="Reminders" hint={prefs.reminders === 'on' ? 'On' : prefs.reminders === 'learning' ? 'Learning' : 'Off'} onPress={() => setShowReminders(true)} />
        {!!native && <LinkRow icon="ellipse" label="Island" hint={prefs.island ? 'On' : 'Off'} onPress={() => setShowIsland(true)} />}
      </View>
      {Platform.OS === 'android' && (
        <Card style={{ marginTop: spacing.md }}>
          <Text style={styles.appLabel}>Widget style</Text>
          <Text style={styles.appDesc}>Hold an empty spot on your home screen to add GoFit widgets.</Text>
          <View style={[styles.chipRow, { marginTop: spacing.md, marginBottom: 0 }]}>
            {([['dark', 'Dark'], ['light', 'Light'], ['clear', 'See-through']] as const).map(([key, label]) => (
              <Pressable key={key} haptic="select" onPress={() => updatePrefs({ widgetStyle: key })} style={[styles.chip, prefs.widgetStyle === key && styles.chipActive]}>
                <Text style={[styles.chipText, prefs.widgetStyle === key && styles.chipTextActive]}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </Card>
      )}

      <Sheet visible={showIsland} onClose={() => setShowIsland(false)} title="Island"><IslandSettings /></Sheet>
      <Sheet visible={showReminders} onClose={() => setShowReminders(false)} title="Reminders"><ReminderSettings /></Sheet>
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
  appCard: { flexDirection: 'row', alignItems: 'center' },
  appLabel: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  appDesc: { fontSize: fontSize.xs, color: colors.text.secondary, marginTop: 2 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.bg.card,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  chipActive: { backgroundColor: colors.accent.greenBg, borderColor: colors.accent.green },
  chipText: { fontSize: fontSize.sm, color: colors.text.muted },
  chipTextActive: { color: colors.accent.green },
});
