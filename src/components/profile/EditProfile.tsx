import { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useStore } from '../../lib/store';
import { Button, Pressable, Sheet } from '../ui';
import { parseNum } from '../../lib/calculators';
import { toast } from '../../lib/feedback';
import { colors, spacing, fontSize, radius } from '../../lib/theme';
import { InputField } from './InputField';

export function EditProfileModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const profile = useStore((s) => s.profile);
  const updateProfile = useStore((s) => s.updateProfile);
  const [name, setName] = useState(profile.name);
  const [age, setAge] = useState(profile.age?.toString() || '');
  const [height, setHeight] = useState(profile.height?.toString() || '');
  const [weight, setWeight] = useState(profile.currentWeight?.toString() || '');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>(profile.gender || 'male');
  const [activity, setActivity] = useState<'sedentary' | 'light' | 'moderate' | 'active' | 'very_active'>(profile.activityLevel || 'moderate');

  useEffect(() => {
    if (visible) {
      setName(profile.name);
      setAge(profile.age?.toString() || '');
      setHeight(profile.height?.toString() || '');
      setWeight(profile.currentWeight?.toString() || '');
      setGender(profile.gender || 'male');
      setActivity(profile.activityLevel || 'moderate');
    }
  }, [visible]);

  const save = () => {
    updateProfile({
      name: name.trim() || profile.name, age: Math.round(parseNum(age)) || undefined, height: parseNum(height) || undefined,
      currentWeight: parseNum(weight) || undefined, gender, activityLevel: activity,
    });
    toast('Profile saved');
    onClose();
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Edit profile">

            <InputField label="Name" value={name} onChange={setName} />
            <InputField label="Age" value={age} onChange={setAge} numeric />
            <InputField label="Height (cm)" value={height} onChange={setHeight} numeric />
            <InputField label="Weight (kg)" value={weight} onChange={setWeight} numeric />

            <Text style={styles.inputLabel}>Gender</Text>
            <View style={styles.chipRow}>
              {['male', 'female', 'other'].map((g) => (
                <Pressable
                  key={g}
                  onPress={() => setGender(g as 'male' | 'female' | 'other')}
                  style={[styles.chip, gender === g && styles.chipActive]}
                >
                  <Text style={[styles.chipText, gender === g && styles.chipTextActive]}>
                    {g.charAt(0).toUpperCase() + g.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.inputLabel}>Activity Level</Text>
            <View style={styles.chipRow}>
              {[
                { key: 'sedentary', label: 'Sedentary' },
                { key: 'light', label: 'Light' },
                { key: 'moderate', label: 'Moderate' },
                { key: 'active', label: 'Active' },
                { key: 'very_active', label: 'Very Active' },
              ].map((a) => (
                <Pressable
                  key={a.key}
                  onPress={() => setActivity(a.key as typeof activity)}
                  style={[styles.chip, activity === a.key && styles.chipActive]}
                >
                  <Text style={[styles.chipText, activity === a.key && styles.chipTextActive]}>
                    {a.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Button title="Save" onPress={save} fullWidth style={{ marginTop: spacing.lg }} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  inputLabel: { fontSize: fontSize.sm, color: colors.text.muted, marginBottom: spacing.xs },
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
