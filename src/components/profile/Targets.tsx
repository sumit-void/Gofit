import { useState, useEffect } from 'react';
import { useStore } from '../../lib/store';
import { Button, Sheet } from '../ui';
import { parseNum } from '../../lib/calculators';
import { toast } from '../../lib/feedback';
import { spacing } from '../../lib/theme';
import { InputField } from './InputField';

export function TargetsModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const profile = useStore((s) => s.profile);
  const updateProfile = useStore((s) => s.updateProfile);
  const [cals, setCals] = useState(profile.calorieTarget.toString());
  const [protein, setProtein] = useState(profile.proteinTarget.toString());
  const [carbs, setCarbs] = useState(profile.carbTarget.toString());
  const [fat, setFat] = useState(profile.fatTarget.toString());
  const [water, setWater] = useState(profile.waterTarget.toString());

  useEffect(() => {
    if (visible) {
      setCals(profile.calorieTarget.toString());
      setProtein(profile.proteinTarget.toString());
      setCarbs(profile.carbTarget.toString());
      setFat(profile.fatTarget.toString());
      setWater(profile.waterTarget.toString());
    }
  }, [visible]);

  const save = () => {
    updateProfile({
      calorieTarget: Math.round(parseNum(cals)) || profile.calorieTarget,
      proteinTarget: Math.round(parseNum(protein)) || profile.proteinTarget,
      carbTarget: Math.round(parseNum(carbs)) || profile.carbTarget,
      fatTarget: Math.round(parseNum(fat)) || profile.fatTarget,
      waterTarget: Math.round(parseNum(water)) || profile.waterTarget,
    });
    toast('Targets updated');
    onClose();
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Daily targets">
          <InputField label="Calories (kcal)" value={cals} onChange={setCals} numeric />
          <InputField label="Protein (g)" value={protein} onChange={setProtein} numeric />
          <InputField label="Carbs (g)" value={carbs} onChange={setCarbs} numeric />
          <InputField label="Fat (g)" value={fat} onChange={setFat} numeric />
          <InputField label="Water (ml)" value={water} onChange={setWater} numeric />
          <Button title="Save Targets" onPress={save} fullWidth style={{ marginTop: spacing.md }} />
    </Sheet>
  );
}
