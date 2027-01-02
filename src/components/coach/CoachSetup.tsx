import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Appear, Bar, Button, Pressable, Sheet } from '../ui';
import { parseNum } from '../../lib/calculators';
import { planFood } from '../../lib/coach';
import { dayKey } from '../../lib/dates';
import { toast } from '../../lib/feedback';
import { haptics } from '../../lib/haptics';
import { useStore } from '../../lib/store';
import { UserProfile } from '../../lib/types';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';

type Draft = Pick<UserProfile, 'goal' | 'level' | 'focus' | 'trainingDays' | 'diet' | 'gender' | 'activityLevel'>;
type Option<K extends keyof Draft> = { value: NonNullable<Draft[K]>; label: string; hint?: string; icon: keyof typeof Ionicons.glyphMap };
type Question = { [K in keyof Draft]-?: { key: K; title: string; options: Option<K>[] } }[keyof Draft];

const QUESTIONS: Question[] = [
  { key: 'goal', title: 'What do you want most?', options: [
    { value: 'fit', label: 'Get fitter', hint: 'More energy and stamina', icon: 'pulse' },
    { value: 'lose', label: 'Lose weight', hint: 'Slowly, so it stays off', icon: 'trending-down' },
    { value: 'muscle', label: 'Build muscle', hint: 'Get stronger and bigger', icon: 'barbell' },
  ] },
  { key: 'focus', title: 'How do you like to train?', options: [
    { value: 'both', label: 'Running and gym', icon: 'infinite' },
    { value: 'run', label: 'Mostly running', icon: 'footsteps' },
    { value: 'gym', label: 'Mostly gym', icon: 'barbell' },
  ] },
  { key: 'level', title: 'How long have you trained?', options: [
    { value: 'beginner', label: 'I\'m new to this', hint: 'I\'ll start you light', icon: 'leaf' },
    { value: 'experienced', label: 'Six months or more', hint: 'I\'ll push you a bit harder', icon: 'flame' },
  ] },
  { key: 'trainingDays', title: 'How many days a week?', options: [
    { value: 2, label: '2 days', icon: 'calendar-outline' }, { value: 3, label: '3 days', hint: 'Good place to start', icon: 'calendar-outline' },
    { value: 4, label: '4 days', icon: 'calendar-outline' }, { value: 5, label: '5 days', icon: 'calendar-outline' },
  ] },
  { key: 'activityLevel', title: 'What is a normal day like?', options: [
    { value: 'sedentary', label: 'Mostly sitting', icon: 'desktop-outline' },
    { value: 'light', label: 'On my feet sometimes', icon: 'walk-outline' },
    { value: 'active', label: 'Moving most of the day', icon: 'bicycle-outline' },
  ] },
  { key: 'diet', title: 'What do you eat?', options: [
    { value: 'veg', label: 'Vegetarian', icon: 'leaf-outline' },
    { value: 'egg', label: 'Vegetarian and eggs', icon: 'egg-outline' },
    { value: 'all', label: 'Everything', icon: 'restaurant-outline' },
  ] },
  { key: 'gender', title: 'Body type for calorie maths', options: [
    { value: 'male', label: 'Male', icon: 'male' }, { value: 'female', label: 'Female', icon: 'female' }, { value: 'other', label: 'Prefer not to say', icon: 'person-outline' },
  ] },
];

export function CoachSetup({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const profile = useStore((s) => s.profile);
  const updateProfile = useStore((s) => s.updateProfile);
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>({});
  const [age, setAge] = useState('');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');

  useEffect(() => {
    if (!visible) return;
    setStep(0);
    setDraft(profile.coachReady ? profile : {});
    setAge(profile.age?.toString() ?? '');
    setHeight(profile.height?.toString() ?? '');
    setWeight(profile.currentWeight?.toString() ?? '');
  }, [visible]);

  const question = QUESTIONS[step];
  const choose = (value: Draft[keyof Draft]) => {
    setDraft((d) => ({ ...d, [question.key]: value }));
    setTimeout(() => setStep((s) => s + 1), 160);
  };

  const finish = () => {
    const body = { age: Math.round(parseNum(age)), height: parseNum(height), currentWeight: parseNum(weight) };
    if (body.age < 10 || body.age > 100 || body.height < 100 || body.height > 230 || body.currentWeight < 25 || body.currentWeight > 300) {
      haptics.error();
      toast('Check your age, height in cm and weight in kg');
      return;
    }
    const next: UserProfile = { ...profile, ...draft, ...body, coachReady: true };
    const { meals, measurements } = useStore.getState();
    const food = planFood(next, meals, measurements, dayKey());
    updateProfile({
      ...draft, ...body, coachReady: true,
      ...(food && { calorieTarget: food.calorieTarget, proteinTarget: food.proteinTarget, carbTarget: food.carbTarget, fatTarget: food.fatTarget }),
    });
    haptics.celebrate();
    toast('Your plan is ready');
    onClose();
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={question ? question.title : 'A few numbers'}>
      <View style={styles.progress}>
        {step > 0 && (
          <Pressable haptic="select" onPress={() => setStep(step - 1)} accessibilityLabel="Previous question">
            <Ionicons name="arrow-back" size={20} color={colors.text.secondary} />
          </Pressable>
        )}
        <View style={{ flex: 1 }}><Bar progress={(step + 1) / (QUESTIONS.length + 1)} color={colors.accent.green} height={5} /></View>
      </View>
      {question ? question.options.map((o, i) => {
        const on = draft[question.key] === o.value;
        return (
          <Appear key={`${step}-${o.label}`} index={i}>
            <Pressable haptic="medium" onPress={() => choose(o.value)} style={[styles.option, on && styles.optionOn]}>
              <Ionicons name={o.icon} size={22} color={on ? colors.accent.green : colors.text.secondary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.optionLabel}>{o.label}</Text>
                {o.hint && <Text style={styles.optionHint}>{o.hint}</Text>}
              </View>
              {on && <Ionicons name="checkmark-circle" size={20} color={colors.accent.green} />}
            </Pressable>
          </Appear>
        );
      }) : (
        <>
          <View style={styles.fields}>
            {([['Age', age, setAge], ['Height (cm)', height, setHeight], ['Weight (kg)', weight, setWeight]] as const).map(([label, value, set]) => (
              <View key={label} style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>{label}</Text>
                <TextInput style={styles.input} value={value} onChangeText={set} keyboardType="decimal-pad" accessibilityLabel={label} />
              </View>
            ))}
          </View>
          <Text style={styles.note}>
            This sets your calories, protein and starting weights. It stays on this phone. If you have a medical condition, are pregnant or are injured, check with a doctor first.
          </Text>
          <Button title="Build my plan" size="lg" onPress={finish} fullWidth />
        </>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  progress: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.xl },
  option: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.lg, padding: spacing.lg, minHeight: 66, marginBottom: spacing.sm,
    backgroundColor: colors.bg.card, borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.bg.card,
  },
  optionOn: { borderColor: colors.accent.green },
  optionLabel: { color: colors.text.primary, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  optionHint: { color: colors.text.secondary, fontSize: fontSize.sm, marginTop: 1 },
  fields: { flexDirection: 'row', gap: spacing.md },
  fieldLabel: { color: colors.text.secondary, fontSize: fontSize.sm, marginBottom: spacing.sm },
  input: {
    backgroundColor: colors.bg.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border.default, minWidth: 0,
    paddingVertical: spacing.lg, textAlign: 'center', fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.text.primary,
  },
  note: { color: colors.text.secondary, fontSize: fontSize.sm, lineHeight: 19, marginVertical: spacing.xl },
});
