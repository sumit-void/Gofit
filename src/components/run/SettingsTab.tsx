import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Card, Pressable } from '../ui';
import { haptics } from '../../lib/haptics';
import { speak } from '../../lib/runCues';
import { useStore } from '../../lib/store';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';

export function SettingsTab() {
  const settings = useStore((s) => s.runSettings);
  const update = useStore((s) => s.updateRunSettings);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.screenTitle}>Run Settings</Text>
      <SettingSwitch
        title="Vibration" desc="Buzz on start, every km, pause and taps" value={settings.haptics}
        onChange={(v) => { update({ haptics: v }); if (v) haptics.split(); }}
      />
      <SettingSwitch
        title="Voice updates" desc="Speak your time and pace every km" value={settings.audioCues}
        onChange={(v) => { update({ audioCues: v }); if (v) speak('Voice updates on'); }}
      />
      <SettingSwitch
        title="Auto-pause" desc="Stop the clock when you stop moving" value={settings.autoPause}
        onChange={(v) => update({ autoPause: v })}
      />
      <SettingSwitch
        title="Vehicle check" desc="Pause when you seem to be on a train, bus or scooter. Uses your footsteps and speed." value={settings.rideCheck}
        onChange={(v) => update({ rideCheck: v })}
      />
      <SettingSwitch
        title="Advanced mode" desc="Show every stat and option across the app" value={settings.advanced}
        onChange={(v) => update({ advanced: v })}
      />
      <SettingSwitch
        title="Street maps" desc="Loads map images from OpenStreetMap, which sees the area shown. Off draws your route only."
        value={settings.mapTiles} onChange={(v) => update({ mapTiles: v })}
      />
      <Card style={styles.settingCard}>
        <Text style={styles.settingName}>Countdown</Text>
        <View style={[styles.chipRow, { marginTop: spacing.sm }]}>
          {[3, 5, 10].map((s) => (
            <Pressable key={s} haptic="select" onPress={() => update({ countdownSeconds: s })}
              style={[styles.chip, settings.countdownSeconds === s && styles.chipActive]}>
              <Text style={[styles.chipText, settings.countdownSeconds === s && styles.chipTextActive]}>{s}s</Text>
            </Pressable>
          ))}
        </View>
      </Card>
    </ScrollView>
  );
}

function SettingSwitch({ title, desc, value, onChange }: {
  title: string; desc: string; value: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <Card style={styles.settingCard}>
      <View style={styles.switchRow}>
        <View style={{ flex: 1, marginRight: spacing.md }}>
          <Text style={styles.settingName}>{title}</Text>
          <Text style={styles.settingDesc}>{desc}</Text>
        </View>
        <Switch
          value={value} onValueChange={(v) => { haptics.select(); onChange(v); }} accessibilityLabel={title}
          trackColor={{ false: colors.bg.elevated, true: colors.brand.blue }} thumbColor="#fff"
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingTop: 20 },
  screenTitle: {
    fontSize: fontSize.xxxl, fontWeight: fontWeight.bold,
    color: colors.text.primary, marginBottom: spacing.lg,
  },
  settingCard: { marginBottom: spacing.md },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  settingName: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  settingDesc: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    backgroundColor: colors.bg.card, borderRadius: radius.full,
    borderWidth: 1, borderColor: colors.border.subtle,
  },
  chipActive: { backgroundColor: colors.brand.blueBg, borderColor: colors.brand.blue },
  chipText: { fontSize: fontSize.sm, color: colors.text.muted },
  chipTextActive: { color: colors.brand.blue },
});
