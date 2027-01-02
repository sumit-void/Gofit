import { useState, useEffect } from 'react';
import { Text } from 'react-native';
import { useStore } from '../../lib/store';
import { Button, Card, Sheet } from '../ui';
import { calcBMI, getBMICategory, calcBMR, calcTDEE, calc1RM, parseNum } from '../../lib/calculators';
import { haptics } from '../../lib/haptics';
import { colors, spacing, fontSize, fontWeight } from '../../lib/theme';
import { InputField } from './InputField';

export function CalculatorModal({ type, visible, onClose }: {
  type: 'bmi' | 'bmr' | '1rm'; visible: boolean; onClose: () => void;
}) {
  const profile = useStore((s) => s.profile);
  const [w, setW] = useState(type === '1rm' ? '' : profile.currentWeight?.toString() || '');
  const [h, setH] = useState(profile.height?.toString() || '');
  const [age, setAge] = useState(profile.age?.toString() || '');
  const [reps, setReps] = useState('');
  const [result, setResult] = useState<string | null>(null);

  useEffect(() => { if (visible) setResult(null); }, [visible]);

  const calculate = () => {
    const weight = parseNum(w);
    const height = parseNum(h);
    const years = parseNum(age);
    const count = Math.round(parseNum(reps));
    const ready = type === 'bmi' ? weight && height : type === 'bmr' ? weight && height && years : weight && count;
    if (!ready) { haptics.error(); setResult('Fill in every field first'); return; }
    if (type === 'bmi') {
      const bmi = calcBMI(weight, height);
      setResult(`BMI: ${bmi} (${getBMICategory(bmi)})`);
    } else if (type === 'bmr') {
      const bmr = calcBMR(weight, height, years, profile.gender || 'male');
      setResult(`BMR: ${bmr} kcal/day\nTDEE: ${calcTDEE(bmr, profile.activityLevel || 'moderate')} kcal/day`);
    } else {
      setResult(`Estimated 1RM: ${calc1RM(weight, count)} kg`);
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={type === 'bmi' ? 'BMI calculator' : type === 'bmr' ? 'BMR & TDEE calculator' : '1RM calculator'}>

          {(type === 'bmi' || type === 'bmr') && (
            <>
              <InputField label="Weight (kg)" value={w} onChange={setW} numeric />
              <InputField label="Height (cm)" value={h} onChange={setH} numeric />
            </>
          )}
          {type === 'bmr' && <InputField label="Age" value={age} onChange={setAge} numeric />}
          {type === '1rm' && (
            <>
              <InputField label="Weight (kg)" value={w} onChange={setW} numeric />
              <InputField label="Reps" value={reps} onChange={setReps} numeric />
            </>
          )}

          <Button title="Calculate" onPress={calculate} fullWidth style={{ marginTop: spacing.md }} />

          {result && (
            <Card style={{ marginTop: spacing.lg, backgroundColor: colors.accent.greenBg }}>
              <Text style={{ color: colors.accent.green, fontSize: fontSize.lg, fontWeight: fontWeight.bold, textAlign: 'center' }}>
                {result}
              </Text>
            </Card>
          )}
    </Sheet>
  );
}
