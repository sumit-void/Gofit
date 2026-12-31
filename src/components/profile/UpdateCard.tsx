import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Bar, Button, Card } from '../ui';
import { APP_VERSION, checkForUpdate, downloadUpdate, installUpdate, useUpdates } from '../../lib/updates';
import { native } from '../../native';
import { colors, fontSize, fontWeight, spacing } from '../../lib/theme';

export function UpdateCard() {
  const { status, release, progress, error } = useUpdates();
  if (!native) return null;
  return (
    <Card style={{ marginBottom: spacing.md }}>
      <Text style={styles.title}>{release ? `Version ${release.version} is here` : `Version ${APP_VERSION}`}</Text>
      {status === 'current' && <Text style={styles.body}>You have the newest version.</Text>}
      {status === 'error' && <Text style={[styles.body, { color: colors.status.warning }]}>{error}</Text>}
      {!!release && <Text style={styles.body} numberOfLines={12}>{release.notes || 'Improvements and fixes.'}</Text>}
      {status === 'downloading' && (
        <View style={{ marginTop: spacing.lg }}>
          <Bar progress={progress} color={colors.accent.green} />
          <Text style={styles.body}>{Math.round(progress * 100)}%</Text>
        </View>
      )}
      {status === 'ready' && <Text style={styles.body}>Downloaded and checked. Android will ask you to confirm. Your data stays.</Text>}
      {status === 'ready' ? <Button title="Install now" onPress={installUpdate} style={styles.btn} />
        : release && status !== 'downloading' ? <Button title={`Update (${release.sizeMb} MB)`} onPress={downloadUpdate} style={styles.btn} />
          : status !== 'downloading' && <Button title="Check for updates" variant="secondary" loading={status === 'checking'} onPress={() => checkForUpdate()} style={styles.btn} />}
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.text.primary, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  body: { color: colors.text.secondary, fontSize: fontSize.sm, lineHeight: 19, marginTop: spacing.xs },
  btn: { marginTop: spacing.lg },
});
