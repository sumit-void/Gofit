import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { formatDistanceToNow } from 'date-fns/formatDistanceToNow';
import { Button, Card, Pressable } from '../ui';
import { cloudSupported, deleteCloudData, signIn, signOut, syncNow, useCloud } from '../../lib/cloud';
import { confirm, toast } from '../../lib/feedback';
import { colors, fontSize, fontWeight, spacing } from '../../lib/theme';

export function CloudCard() {
  const { on, email, lastSync, status, error } = useCloud();
  if (!cloudSupported) return null;

  const connect = async () => {
    const { ok, restored } = await signIn();
    if (ok) toast(restored ? 'Signed in. Your data is back.' : 'Signed in. Your data is backed up.');
  };

  return (
    <Card style={{ marginBottom: spacing.md }}>
      <View style={styles.head}>
        <Ionicons name="logo-google" size={18} color={colors.text.primary} />
        <Text style={styles.title}>{on ? email ?? 'Signed in with Google' : 'Back up to your Google account'}</Text>
      </View>
      <Text style={styles.body}>
        {on ? (lastSync ? `Last saved ${formatDistanceToNow(lastSync, { addSuffix: true })}. Saves by itself.` : 'Saving…')
          : 'Saves everything to a private folder in your own Google Drive. Sign in on a new phone and it all comes back.'}
      </Text>
      {error && <Text style={[styles.body, { color: colors.status.warning }]}>{error}</Text>}
      {on ? (
        <>
          <Button title="Save now" variant="secondary" loading={status === 'syncing'} onPress={() => syncNow()} style={styles.btn} />
          <View style={styles.links}>
            <Pressable onPress={() => { signOut(); toast('Signed out. Your data is still on this phone.'); }}><Text style={styles.link}>Sign out</Text></Pressable>
            <Pressable haptic="none" onPress={() => confirm('Delete your cloud backup?', 'The copy in Google Drive is removed. This phone keeps its data.', 'Delete', async () => {
              toast((await deleteCloudData()) ? 'Cloud backup deleted' : 'Couldn\'t delete it. Try again.');
            })}><Text style={[styles.link, { color: colors.status.error }]}>Delete cloud backup</Text></Pressable>
          </View>
        </>
      ) : <Button title="Continue with Google" loading={status === 'syncing'} onPress={connect} style={styles.btn} />}
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { flex: 1, color: colors.text.primary, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  body: { color: colors.text.secondary, fontSize: fontSize.sm, lineHeight: 19, marginTop: spacing.sm },
  btn: { marginTop: spacing.lg },
  links: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.lg },
  link: { color: colors.text.secondary, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
});
