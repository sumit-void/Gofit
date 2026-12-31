import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { Button, Card, Pressable } from '../ui';
import { toast } from '../../lib/feedback';
import { useToday } from '../../lib/dates';
import { currentHabits, turnOnReminders } from '../../lib/reminders';
import { clockText, daysLearned, Habit, LEARNING_DAYS } from '../../lib/schedule';
import { useStore } from '../../lib/store';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';

const NAMES = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', water: 'Water', run: 'Run', gym: 'Workout', coach: 'Coach' };
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const QUIET: [string, number, number][] = [['9 pm to 8 am', 21 * 60, 8 * 60], ['10 pm to 7 am', 22 * 60, 7 * 60], ['11 pm to 6 am', 23 * 60, 6 * 60]];

export const habitDays = (h: Habit) => (h.days.length === 7 ? 'every day' : h.days.length === 5 ? 'weekdays' : h.days.length === 2 ? 'weekends' : h.days.map((d) => DAY_NAMES[d]).join(', '));

export async function enableReminders() {
  if (await turnOnReminders()) toast('Reminders are on');
  else toast('Allow notifications for GoFit in your phone\'s settings');
}

export function ReminderSettings() {
  const today = useToday();
  const prefs = useStore((s) => s.prefs);
  const update = useStore((s) => s.updatePrefs);
  const learned = daysLearned(prefs.firstDay, today);
  const habits = currentHabits();
  const left = LEARNING_DAYS - learned;

  return (
    <View>
      <Card style={{ marginBottom: spacing.lg }}>
        <Text style={styles.title}>{left > 0 ? `Learning your routine, ${left} day${left > 1 ? 's' : ''} to go` : habits.length ? 'What I\'ve learned' : 'Not enough to go on yet'}</Text>
        {left > 0 || !habits.length
          ? <Text style={styles.body}>Log meals, water and training when they happen. I only remind you about things you do at a steady time.</Text>
          : habits.map((h) => (
            <View key={`${h.kind}${h.days}${h.minute}`} style={styles.habit}>
              <Text style={styles.habitName}>{NAMES[h.kind]}</Text>
              <Text style={styles.body}>{clockText(h.minute)}, {habitDays(h)}</Text>
            </View>
          ))}
      </Card>
      {prefs.reminders === 'on' ? (
        <>
          {([['remindMeals', 'Meals'], ['remindWater', 'Water'], ['remindTraining', 'Runs and workouts']] as const).map(([key, label]) => (
            <View key={key} style={styles.row}>
              <Text style={styles.title}>{label}</Text>
              <Switch value={prefs[key]} onValueChange={(v) => update({ [key]: v })} accessibilityLabel={label}
                trackColor={{ false: colors.bg.elevated, true: colors.accent.green }} thumbColor="#fff" />
            </View>
          ))}
          <Text style={[styles.title, { marginTop: spacing.lg }]}>Quiet hours</Text>
          <View style={styles.chips}>
            {QUIET.map(([label, from, to]) => (
              <Pressable key={label} haptic="select" onPress={() => update({ quietFrom: from, quietTo: to })} style={[styles.chip, prefs.quietFrom === from && styles.chipOn]}>
                <Text style={styles.chipText}>{label}</Text>
              </Pressable>
            ))}
          </View>
          <Button title="Turn off reminders" variant="ghost" onPress={() => update({ reminders: 'off' })} style={{ marginTop: spacing.lg }} />
        </>
      ) : <Button title="Turn on reminders" onPress={enableReminders} fullWidth />}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.text.primary, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  body: { color: colors.text.secondary, fontSize: fontSize.sm, lineHeight: 19, marginTop: spacing.xs },
  habit: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.md },
  habitName: { color: colors.text.primary, fontSize: fontSize.md },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  chip: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.full, backgroundColor: colors.bg.card, borderWidth: 1, borderColor: colors.bg.card },
  chipOn: { borderColor: colors.accent.green },
  chipText: { color: colors.text.primary, fontSize: fontSize.sm },
});
