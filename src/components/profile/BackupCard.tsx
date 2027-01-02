import { View, Text, StyleSheet } from 'react-native';
import { useStore } from '../../lib/store';
import { Button, Card } from '../ui';
import { exportBackup, pickBackup } from '../../lib/backup';
import { confirm, toast } from '../../lib/feedback';
import { haptics } from '../../lib/haptics';
import { colors, spacing, fontSize } from '../../lib/theme';

export function BackupCard() {
  const restore = async () => {
    try {
      const backup = await pickBackup();
      if (!backup) return;
      const { runs: r, workouts: w } = backup.data;
      confirm('Restore this backup?', `It has ${r.length} runs and ${w.length} workouts, and replaces everything in the app now.`, 'Restore', () => {
        useStore.getState().restoreBackup(backup).then(() => { haptics.success(); toast('Backup restored'); });
      });
    } catch {
      haptics.error();
      toast('That file isn\'t a GoFit backup');
    }
  };

  return (
    <Card>
      <Text style={styles.appDesc}>Or keep a copy yourself. Save a backup file before you uninstall.</Text>
      <View style={styles.backupRow}>
        <Button title="Back up" variant="secondary" style={{ flex: 1 }} onPress={() => exportBackup().catch(() => toast('Couldn\'t create the backup'))} />
        <Button title="Restore" variant="secondary" style={{ flex: 1 }} onPress={restore} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  backupRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  appDesc: { fontSize: fontSize.xs, color: colors.text.secondary, marginTop: 2 },
});
