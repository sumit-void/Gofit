import { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useStore } from '../../lib/store';
import { Button, Sheet } from '../ui';
import { parseNum } from '../../lib/calculators';
import { dayKey } from '../../lib/dates';
import { toast } from '../../lib/feedback';
import { haptics } from '../../lib/haptics';
import { colors, spacing, fontSize } from '../../lib/theme';
import { InputField } from './InputField';

export function BodyMeasurementsModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const addMeasurement = useStore((s) => s.addMeasurement);
  const updateProfile = useStore((s) => s.updateProfile);
  const [chest, setChest] = useState('');
  const [waist, setWaist] = useState('');
  const [hips, setHips] = useState('');
  const [biceps, setBiceps] = useState('');
  const [thighs, setThighs] = useState('');
  const [bodyFat, setBodyFat] = useState('');
  const [weight, setWeight] = useState('');

  useEffect(() => {
    if (visible) {
      setChest(''); setWaist(''); setHips('');
      setBiceps(''); setThighs(''); setBodyFat('');
      setWeight('');
    }
  }, [visible]);

  const save = () => {
    const fields = { chest, waist, hips, biceps, thighs, bodyFat, weight };
    const m = Object.fromEntries(
      Object.entries(fields).map(([key, text]) => [key, parseNum(text)]).filter(([, n]) => n),
    ) as Partial<Record<keyof typeof fields, number>>;
    if (Object.keys(m).length === 0) { haptics.error(); return; }
    addMeasurement({ date: dayKey(), ...m });
    if (m.weight) updateProfile({ currentWeight: m.weight });
    toast('Measurements saved');
    onClose();
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Body measurements">

            <Text style={styles.measureHint}>Enter any measurements you want to track</Text>

            <View style={styles.measureFormRow}>
              <View style={styles.measureFormItem}>
                <InputField label="Chest (cm)" value={chest} onChange={setChest} numeric />
              </View>
              <View style={styles.measureFormItem}>
                <InputField label="Waist (cm)" value={waist} onChange={setWaist} numeric />
              </View>
            </View>
            <View style={styles.measureFormRow}>
              <View style={styles.measureFormItem}>
                <InputField label="Hips (cm)" value={hips} onChange={setHips} numeric />
              </View>
              <View style={styles.measureFormItem}>
                <InputField label="Biceps (cm)" value={biceps} onChange={setBiceps} numeric />
              </View>
            </View>
            <View style={styles.measureFormRow}>
              <View style={styles.measureFormItem}>
                <InputField label="Thighs (cm)" value={thighs} onChange={setThighs} numeric />
              </View>
              <View style={styles.measureFormItem}>
                <InputField label="Body Fat (%)" value={bodyFat} onChange={setBodyFat} numeric />
              </View>
            </View>
            <InputField label="Weight (kg)" value={weight} onChange={setWeight} numeric />

            <Button title="Save Measurements" onPress={save} fullWidth style={{ marginTop: spacing.lg }} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  measureHint: { fontSize: fontSize.sm, color: colors.text.muted, marginBottom: spacing.lg },
  measureFormRow: { flexDirection: 'row', gap: spacing.md },
  measureFormItem: { flex: 1 },
});
