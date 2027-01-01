import React, { useEffect, useState } from 'react';
import { Linking, Platform, StyleSheet, Text, TextInput } from 'react-native';
import { Button, Sheet } from '../ui';
import { checkPlateKey, getPlateKey, KEY_PAGE, setPlateKey } from '../../lib/api/plate';
import { toast } from '../../lib/feedback';
import { haptics } from '../../lib/haptics';
import { colors, fontSize, radius, spacing } from '../../lib/theme';

export function PlateSetup({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [key, setKey] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  useEffect(() => { if (visible) { setKey(''); setProblem(''); getPlateKey().then((k) => setSaved(!!k)); } }, [visible]);

  const save = async () => {
    const clean = key.trim();
    if (clean.length < 20 || /\s/.test(clean)) { haptics.error(); setProblem('That doesn\'t look like a full key. Copy it again.'); return; }
    setBusy(true); setProblem('');
    const result = await checkPlateKey(clean);
    setBusy(false);
    if (result !== 'ok') { haptics.error(); setProblem(result === 'bad' ? 'Google didn\'t accept this key. Copy it again.' : 'Couldn\'t reach Google. Check your internet and try again.'); return; }
    await setPlateKey(clean);
    haptics.success(); onClose(); toast('Photo reading is on');
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Photo reading">
      <Text style={styles.text}>Google's Gemini can look at your plate and estimate what's on it. It also helps with foods GoFit doesn't know.</Text>
      {['Tap the button below and sign in to Google.', 'Press "Create API key" and copy it. It\'s free and needs no card.', 'Paste it here.'].map((t, i) => <Text key={t} style={styles.step}>{i + 1}. {t}</Text>)}
      <Button title="Get my free key" variant="secondary" onPress={() => Linking.openURL(KEY_PAGE)} fullWidth style={{ marginTop: spacing.lg }} />
      <TextInput
        style={styles.input} value={key} onChangeText={setKey} placeholder="Paste your key" placeholderTextColor={colors.text.muted}
        autoCapitalize="none" autoCorrect={false} secureTextEntry accessibilityLabel="Your key"
      />
      {!!problem && <Text style={styles.problem}>{problem}</Text>}
      <Button title="Turn on" loading={busy} onPress={save} fullWidth />
      <Text style={styles.small}>
        Only the photo you choose and your words about it go to Google, straight from your phone. On the free plan Google may use them to improve its products, so keep people and papers out of the picture.
        Your key is stored encrypted on this phone and isn't in your backups.
      </Text>
      {Platform.OS === 'web' && <Text style={styles.small}>In the browser the key is forgotten when you close the page.</Text>}
      {saved && <Button title="Turn off and delete my key" variant="ghost" onPress={async () => { await setPlateKey(null); onClose(); toast('Photo reading is off'); }} />}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  text: { color: colors.text.secondary, fontSize: fontSize.md, lineHeight: 21, marginBottom: spacing.sm },
  step: { color: colors.text.primary, fontSize: fontSize.md, lineHeight: 22, marginTop: spacing.sm },
  input: { backgroundColor: colors.bg.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border.default, padding: spacing.lg, fontSize: fontSize.md, color: colors.text.primary, marginVertical: spacing.md },
  problem: { color: colors.status.warning, fontSize: fontSize.sm, marginBottom: spacing.md },
  small: { color: colors.text.muted, fontSize: fontSize.sm, lineHeight: 19, marginVertical: spacing.md },
});
