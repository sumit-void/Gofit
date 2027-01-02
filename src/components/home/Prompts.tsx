import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Button, Card, Pressable, Sheet } from '../ui';
import { native } from '../../native';
import { IslandSettings } from '../profile/IslandSettings';
import { enableReminders, habitDays } from '../profile/ReminderSettings';
import { currentHabits } from '../../lib/reminders';
import { clockText } from '../../lib/schedule';
import { stepsSupported } from '../../lib/steps';
import { useStore } from '../../lib/store';
import { useUpdates } from '../../lib/updates';
import { colors, fontSize, fontWeight, spacing } from '../../lib/theme';

/** At most one card at a time, so Home never turns into a list of requests. */
export function Prompts() {
  const [island, setIsland] = useState(false);
  return (
    <>
      <PromptPicker setIsland={setIsland} />
      <Sheet visible={island} onClose={() => setIsland(false)} title="Island"><IslandSettings /></Sheet>
    </>
  );
}

function PromptPicker({ setIsland }: { setIsland: (on: boolean) => void }) {
  const prefs = useStore((s) => s.prefs);
  const hasActivity = useStore((s) => s.runs.length + s.workouts.length + Object.keys(s.meals).length > 0);
  const updatePrefs = useStore((s) => s.updatePrefs);
  const release = useUpdates((s) => s.release);

  if (release) {
    return <Prompt icon="sparkles" title={`GoFit ${release.version} is ready`} text="See what's new and update from your profile." action="See update" onPress={() => router.navigate('/(tabs)/profile')} />;
  }
  if (prefs.reminders === 'learning') {
    const habits = currentHabits();
    if (habits.length) {
      const h = habits[0];
      return (
        <Prompt
          icon="notifications" title="I've learned your routine" action="Remind me" onPress={enableReminders}
          text={`For example, ${h.kind} around ${clockText(h.minute)} on ${habitDays(h)}. Want a nudge at your usual times?`}
          onDismiss={() => updatePrefs({ reminders: 'off' })}
        />
      );
    }
  }
  if (!!native && !prefs.island && !prefs.islandSeen && hasActivity) {
    return <Prompt icon="ellipse" title="Get the GoFit island" text="See your run or workout in a small pill while you use other apps." action="Set it up" onPress={() => { updatePrefs({ islandSeen: true }); setIsland(true); }} onDismiss={() => updatePrefs({ islandSeen: true })} />;
  }
  if (!prefs.steps && hasActivity && stepsSupported()) {
    return <Prompt icon="walk" title="Count your steps too?" text="GoFit can count your walking all day, even when it's closed." action="Set up steps" onPress={() => router.push('/steps')} />;
  }
  return null;
}

function Prompt({ icon, title, text, action, onPress, onDismiss }: {
  icon: keyof typeof Ionicons.glyphMap; title: string; text: string; action: string; onPress: () => void; onDismiss?: () => void;
}) {
  return (
    <Card style={{ marginBottom: spacing.lg }}>
      <View style={styles.head}>
        <Ionicons name={icon} size={20} color={colors.accent.greenLight} />
        <Text style={styles.title}>{title}</Text>
        {onDismiss && <Pressable onPress={onDismiss} accessibilityLabel="No thanks"><Ionicons name="close" size={18} color={colors.text.muted} /></Pressable>}
      </View>
      <Text style={styles.text}>{text}</Text>
      <Button title={action} variant="secondary" onPress={onPress} style={{ marginTop: spacing.lg }} />
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { flex: 1, color: colors.text.primary, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  text: { color: colors.text.secondary, fontSize: fontSize.sm, lineHeight: 19, marginTop: spacing.sm },
});
