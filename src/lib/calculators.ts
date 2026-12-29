export function calcBMI(weightKg: number, heightCm: number): number {
  const heightM = heightCm / 100;
  return Math.round((weightKg / (heightM * heightM)) * 10) / 10;
}

export function getBMICategory(bmi: number): string {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
}

export function calcBMR(
  weightKg: number,
  heightCm: number,
  age: number,
  gender: 'male' | 'female' | 'other'
): number {
  if (gender === 'female') {
    return Math.round(447.593 + 9.247 * weightKg + 3.098 * heightCm - 4.33 * age);
  }
  return Math.round(88.362 + 13.397 * weightKg + 4.799 * heightCm - 5.677 * age);
}

export function calcTDEE(
  bmr: number,
  activity: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active'
): number {
  const multipliers = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9,
  };
  return Math.round(bmr * multipliers[activity]);
}

export function calc1RM(weight: number, reps: number): number {
  if (reps === 1) return weight;
  if (reps <= 0 || weight <= 0) return 0;
  return Math.round(weight * (1 + reps / 30));
}

export function calcWilks(
  totalKg: number,
  bodyweightKg: number,
  gender: 'male' | 'female' | 'other'
): number {
  const x = bodyweightKg;
  let coeff: number;
  if (gender === 'female') {
    coeff =
      594.31747775582 /
      (-27.23842536447 +
        16.2606339267 * x -
        0.002497626 * x ** 2 -
        0.00013152 * x ** 3 +
        0.0000093484 * x ** 4 -
        0.00000028104 * x ** 5);
  } else {
    coeff =
      500.0 /
      (-216.0475144 +
        16.2606339267 * x -
        0.002388645 * x ** 2 -
        0.00113732 * x ** 3 +
        0.00000701863 * x ** 4 -
        0.00000001291 * x ** 5);
  }
  return Math.round(totalKg * Math.abs(coeff) * 10) / 10;
}

export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function formatPace(paceMinPerKm: number): string {
  if (!paceMinPerKm || !isFinite(paceMinPerKm)) return '--:--';
  const total = Math.round(paceMinPerKm * 60);
  return `${Math.floor(total / 60)}:${(total % 60).toString().padStart(2, '0')}`;
}

export function parseNum(text: string): number {
  const n = parseFloat(text.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : 0;
}
