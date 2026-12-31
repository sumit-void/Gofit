import React, { useCallback, useEffect, useState } from 'react';
import { AppState, StyleSheet, Switch, Text, View } from 'react-native';
import { Button, Card } from '../ui';
import { toast } from '../../lib/feedback';
import { haptics } from '../../lib/haptics';
import { useStore } from '../../lib/store';
import { native } from '../../native';
import { colors, fontSize, fontWeight, spacing } from '../../lib/theme';

export function IslandSettings() {
  const on = useStore((s) => s.prefs.island);
  const updatePrefs = useStore((s) => s.updatePrefs);
  const [allowed, setAllowed] = useState(() => native?.canFloat() ?? false);
  const [waiting, setWaiting] = useState(false);
  const refresh = useCallback(() => setAllowed(native?.canFloat() ?? false), []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') refresh(); });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (waiting && allowed) { setWaiting(false); updatePrefs({ island: true }); haptics.success(); toast('Your island is ready'); }
  }, [waiting, allowed]);

  if (!native) return null;
  const phone = native.phoneInfo();
  const samsung = phone.maker.toLowerCase() === 'samsung';

  const toggle = (next: boolean) => {
    haptics.select();
    if (next && !allowed) { setWaiting(true); native!.openFloatSettings(); return; }
    updatePrefs({ island: next });
  };

  return (
    <View>
      <Card style={{ marginBottom: spacing.lg }}>
        <View style={styles.row}>
          <Text style={[styles.title, { flex: 1 }]}>GoFit island</Text>
          <Switch value={on && allowed} onValueChange={toggle} accessibilityLabel="GoFit island" trackColor={{ false: colors.bg.elevated, true: colors.accent.green }} thumbColor="#fff" />
        </View>
        <Text style={styles.body}>
          A small pill near your camera while you run or lift and use other apps. Tap it for buttons, drag it to move it. Works on every phone.
        </Text>
        {!allowed && <Text style={styles.body}>Android will ask for “Display over other apps”. Find GoFit there and allow it. It only shows during a run or workout.</Text>}
      </Card>

      {samsung && (
        <Card>
          <Text style={styles.title}>Samsung Now Bar</Text>
          {phone.sdk >= 36 ? (
            <>
              <Text style={styles.body}>Samsung hides other apps from the Now Bar until you allow them. To switch that on:</Text>
              {[
                'Open Settings, About phone, Software information.',
                'Tap Build number 7 times. Enter your PIN if asked.',
                'Go back to Settings and open Developer options at the bottom.',
                'Turn on “Live notifications for all apps”.',
              ].map((t, i) => <Text key={t} style={styles.step}>{i + 1}. {t}</Text>)}
              <Text style={styles.body}>Can't find that switch? Your version doesn't offer it yet, so use the GoFit island above. Leave the other developer options alone.</Text>
              <Button title="Open settings" variant="secondary" onPress={() => native!.openDeveloperSettings()} style={{ marginTop: spacing.lg }} />
            </>
          ) : (
            <Text style={styles.body}>Your phone's version{phone.oneUi ? ` (One UI ${phone.oneUi})` : ''} only shows apps that Samsung has approved there. Use the GoFit island above instead.</Text>
          )}
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  title: { color: colors.text.primary, fontSize: fontSize.lg, fontWeight: fontWeight.semibold },
  body: { color: colors.text.secondary, fontSize: fontSize.sm, lineHeight: 20, marginTop: spacing.sm },
  step: { color: colors.text.primary, fontSize: fontSize.sm, lineHeight: 21, marginTop: spacing.sm },
});
