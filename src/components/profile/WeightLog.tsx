import { useState, useEffect } from 'react';
import { Text, StyleSheet } from 'react-native';
import { useStore } from '../../lib/store';
import { Button, Sheet } from '../ui';
import { parseNum } from '../../lib/calculators';
import { dayKey } from '../../lib/dates';
import { toast } from '../../lib/feedback';
import { haptics } from '../../lib/haptics';
import { colors, spacing, fontSize } from '../../lib/theme';
import { InputField } from './InputField';

export function WeightLogModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const addMeasurement = useStore((s) => s.addMeasurement);
  const updateProfile = useStore((s) => s.updateProfile);
  const [weight, setWeight] = useState('');

  const [invalid, setInvalid] = useState(false);

  useEffect(() => { if (visible) { setWeight(''); setInvalid(false); } }, [visible]);

  const save = () => {
    const w = parseNum(weight);
    if (w < 20 || w > 400) { haptics.error(); setInvalid(true); return; }
    addMeasurement({
      date: dayKey(),
      weight: w,
    });
    updateProfile({ currentWeight: w });
    toast(`Weight logged: ${w} kg`);
    onClose();
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Log weight">
          <InputField label="Weight (kg)" value={weight} onChange={setWeight} numeric />
          {invalid && <Text style={styles.invalid}>Enter a weight between 20 and 400 kg</Text>}
          <Button title="Save" onPress={save} fullWidth style={{ marginTop: spacing.md }} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  invalid: { fontSize: fontSize.sm, color: colors.status.error },
});
