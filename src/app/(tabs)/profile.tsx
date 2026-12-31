import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TextInput, Switch, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useStore } from '../../lib/store';
import { Button, Card, Pressable, ProgressRing, Sheet } from '../../components/ui';
import { calcBMI, getBMICategory, calcBMR, calcTDEE, calc1RM, parseNum } from '../../lib/calculators';
import { native } from '../../native';
import { CloudCard } from '../../components/profile/CloudCard';
import { IslandSettings } from '../../components/profile/IslandSettings';
import { ReminderSettings } from '../../components/profile/ReminderSettings';
import { UpdateCard } from '../../components/profile/UpdateCard';
import { exportBackup, pickBackup } from '../../lib/backup';
import { dayKey, relativeDay } from '../../lib/dates';
import { confirm, toast } from '../../lib/feedback';
import { haptics } from '../../lib/haptics';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';

export default function ProfileScreen() {
  const profile = useStore((s) => s.profile);
  const measurements = useStore((s) => s.measurements);
  const deleteMeasurement = useStore((s) => s.deleteMeasurement);
  const runningPRs = useStore((s) => s.runningPRs);
  const settings = useStore((s) => s.runSettings);
  const updateSettings = useStore((s) => s.updateRunSettings);
  const prefs = useStore((s) => s.prefs);
  const updatePrefs = useStore((s) => s.updatePrefs);
  const [showReminders, setShowReminders] = useState(false);
  const [showIsland, setShowIsland] = useState(false);
  const workouts = useStore((s) => s.workouts);
  const runs = useStore((s) => s.runs);
  const streak = useStore((s) => s.streak);
  const personalRecords = useStore((s) => s.personalRecords);
  const logout = useStore((s) => s.logout);

  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showWeightLog, setShowWeightLog] = useState(false);
  const [showCalcModal, setShowCalcModal] = useState<'bmi' | 'bmr' | '1rm' | null>(null);
  const [showTargets, setShowTargets] = useState(false);
  const [showMeasurements, setShowMeasurements] = useState(false);

  const latest = (key: 'chest' | 'waist' | 'hips' | 'biceps' | 'thighs' | 'bodyFat') => measurements.find((m) => m[key])?.[key];
  const body = [
    { label: 'Chest', value: latest('chest'), unit: 'cm', icon: 'body', color: colors.brand.blue },
    { label: 'Waist', value: latest('waist'), unit: 'cm', icon: 'resize', color: '#8B5CF6' },
    { label: 'Hips', value: latest('hips'), unit: 'cm', icon: 'ellipse', color: colors.accent.green },
    { label: 'Biceps', value: latest('biceps'), unit: 'cm', icon: 'fitness', color: colors.status.warning },
    { label: 'Thighs', value: latest('thighs'), unit: 'cm', icon: 'walk', color: '#06B6D4' },
    { label: 'Body Fat', value: latest('bodyFat'), unit: '%', icon: 'analytics', color: colors.status.error },
  ].filter((m) => m.value);
  const weights = measurements.filter((m) => m.weight);

  const requested = useStore((s) => s.weightRequested);
  useEffect(() => {
    if (!requested) return;
    useStore.setState({ weightRequested: false });
    setShowWeightLog(true);
  }, [requested]);

  const bmi = profile.currentWeight && profile.height
    ? calcBMI(profile.currentWeight, profile.height)
    : null;
  const bmr = profile.currentWeight && profile.height && profile.age && profile.gender
    ? calcBMR(profile.currentWeight, profile.height, profile.age, profile.gender)
    : null;
  const tdee = bmr && profile.activityLevel ? calcTDEE(bmr, profile.activityLevel) : null;

  const restore = async () => {
    try {
      const backup = await pickBackup();
      if (!backup) return;
      const { runs: r, workouts: w } = backup.data;
      confirm('Restore this backup?', `It has ${r.length} runs and ${w.length} workouts, and replaces everything in the app now.`, 'Restore', () => {
        useStore.getState().restoreBackup(backup).then(() => { haptics.success(); toast('Backup restored'); });
      });
    } catch {
      haptics.error();
      toast('That file isn\'t a GoFit backup');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.screenTitle}>Profile</Text>

      {/* Profile Card */}
      <Card style={styles.profileCard}>
        <View style={styles.profileRow}>
          <LinearGradient
            colors={[colors.accent.green, colors.accent.greenDark]}
            style={styles.avatar}
          >
            <Text style={styles.avatarText}>
              {profile.name.charAt(0).toUpperCase()}
            </Text>
          </LinearGradient>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{profile.name}</Text>
            {profile.email && <Text style={styles.profileEmail}>{profile.email}</Text>}
            <View style={styles.badgeRow}>
              <View style={styles.badge}>
                <Ionicons name="flame" size={12} color={colors.status.warning} />
                <Text style={styles.badgeText}>{streak.currentStreak} day streak</Text>
              </View>
              <View style={styles.badge}>
                <Ionicons name="barbell" size={12} color={colors.accent.green} />
                <Text style={styles.badgeText}>{workouts.length} workouts</Text>
              </View>
            </View>
          </View>
          <Pressable onPress={() => setShowEditProfile(true)}>
            <Ionicons name="create-outline" size={20} color={colors.text.muted} />
          </Pressable>
        </View>
      </Card>

      {/* Stats Row */}
      <View style={styles.statsRow}>
        {[
          { label: 'Workouts', value: workouts.length.toString(), icon: 'barbell' as const, color: colors.accent.green },
          { label: 'Runs', value: runs.length.toString(), icon: 'footsteps' as const, color: colors.brand.blue },
          { label: 'PRs', value: (personalRecords.length + runningPRs.length).toString(), icon: 'trophy' as const, color: colors.status.warning },
        ].map((s, i) => (
          <View key={i} style={styles.statBox}>
            <View style={[styles.statIcon, { backgroundColor: s.color + '20' }]}>
              <Ionicons name={s.icon} size={16} color={s.color} />
            </View>
            <Text style={styles.statValue}>{s.value}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </View>
        ))}
      </View>

      {/* Body Stats */}
      {(bmi || bmr) && (
        <Card style={styles.bodyCard}>
          <Text style={styles.sectionTitle}>Body Stats</Text>
          <View style={styles.bodyStatsRow}>
            {bmi && (
              <View style={styles.bodyStat}>
                <ProgressRing
                  progress={Math.min(bmi / 40, 1)}
                  size={80}
                  strokeWidth={6}
                  color={bmi < 25 ? colors.accent.green : bmi < 30 ? colors.status.warning : colors.status.error}
                  value={bmi.toString()}
                  label="BMI"
                />
                <Text style={styles.bodyStatSub}>{getBMICategory(bmi)}</Text>
              </View>
            )}
            {bmr && (
              <View style={styles.bodyStat}>
                <Text style={styles.bodyStatBig}>{bmr}</Text>
                <Text style={styles.bodyStatLabel}>BMR</Text>
                <Text style={styles.bodyStatSub}>kcal/day</Text>
              </View>
            )}
            {tdee && (
              <View style={styles.bodyStat}>
                <Text style={styles.bodyStatBig}>{tdee}</Text>
                <Text style={styles.bodyStatLabel}>TDEE</Text>
                <Text style={styles.bodyStatSub}>kcal/day</Text>
              </View>
            )}
          </View>
        </Card>
      )}

      {/* Tools */}
      <Text style={styles.sectionTitle}>Tools</Text>
      <View style={styles.toolsGrid}>
        {[
          { label: 'BMI Calc', icon: 'body' as const, action: () => setShowCalcModal('bmi') },
          { label: 'BMR/TDEE', icon: 'calculator' as const, action: () => setShowCalcModal('bmr') },
          { label: '1RM Calc', icon: 'barbell' as const, action: () => setShowCalcModal('1rm') },
          { label: 'Log Weight', icon: 'scale' as const, action: () => setShowWeightLog(true) },
          { label: 'Body Measure', icon: 'resize' as const, action: () => setShowMeasurements(true) },
          { label: 'Set Targets', icon: 'flag' as const, action: () => setShowTargets(true) },
        ].map((t) => (
          <Pressable
            key={t.label}
            onPress={t.action}
            style={({ pressed }) => [styles.toolCard, pressed && { opacity: 0.85 }]}
          >
            <Ionicons name={t.icon} size={22} color={colors.accent.green} />
            <Text style={styles.toolLabel}>{t.label}</Text>
          </Pressable>
        ))}
      </View>

      {/* Body Measurements */}
      {body.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Body Measurements</Text>
          <Card style={styles.measureCard}>
            <View style={styles.measureGrid}>
              {body.map((m) => (
                <View key={m.label} style={styles.measureItem}>
                  <View style={[styles.measureIconWrap, { backgroundColor: m.color + '20' }]}>
                    <Ionicons name={m.icon as keyof typeof Ionicons.glyphMap} size={16} color={m.color} />
                  </View>
                  <Text style={styles.measureValue}>{m.value}{m.unit}</Text>
                  <Text style={styles.measureLabel}>{m.label}</Text>
                </View>
              ))}
            </View>
          </Card>
        </>
      )}

      {/* Weight History */}
      {weights.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Weight History</Text>
          {weights.slice(0, 5).map((m) => (
            <Card key={m.id} style={styles.weightCard}>
              <View style={styles.weightRow}>
                <Text style={styles.weightDate}>{relativeDay(m.date)}</Text>
                <View style={styles.weightRight}>
                  <Text style={styles.weightValue}>{m.weight} kg</Text>
                  <Pressable
                    accessibilityLabel="Delete entry" haptic="none"
                    onPress={() => confirm('Delete this entry?', `${m.weight} kg, ${relativeDay(m.date)}`, 'Delete', () => deleteMeasurement(m.id))}
                  >
                    <Ionicons name="trash-outline" size={16} color={colors.text.muted} />
                  </Pressable>
                </View>
              </View>
            </Card>
          ))}
        </>
      )}

      {/* App settings */}
      <Text style={styles.sectionTitle}>App</Text>
      <Card style={styles.appCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.appLabel}>Vibration</Text>
          <Text style={styles.appDesc}>Feel taps, splits, timers and records</Text>
        </View>
        <Switch
          value={settings.haptics} accessibilityLabel="Vibration"
          onValueChange={(v) => { updateSettings({ haptics: v }); if (v) haptics.celebrate(); }}
          trackColor={{ false: colors.bg.elevated, true: colors.accent.green }} thumbColor="#fff"
        />
      </Card>

      <Card style={{ ...styles.appCard, marginTop: spacing.md }}>
        <View style={{ flex: 1 }}>
          <Text style={styles.appLabel}>Advanced mode</Text>
          <Text style={styles.appDesc}>Show every stat, chart and option in the app</Text>
        </View>
        <Switch
          value={settings.advanced} accessibilityLabel="Advanced mode"
          onValueChange={(v) => { haptics.select(); updateSettings({ advanced: v }); }}
          trackColor={{ false: colors.bg.elevated, true: colors.accent.green }} thumbColor="#fff"
        />
      </Card>

      <View style={{ marginTop: spacing.md }}>
        <LinkRow icon="walk" label="Steps" hint={prefs.steps ? 'Counting all day' : 'Off'} onPress={() => router.push('/steps')} />
        <LinkRow icon="trending-up" label="Progress charts" onPress={() => router.push('/progress')} />
        <LinkRow icon="notifications" label="Reminders" hint={prefs.reminders === 'on' ? 'On' : prefs.reminders === 'learning' ? 'Learning' : 'Off'} onPress={() => setShowReminders(true)} />
        {!!native && <LinkRow icon="ellipse" label="Island" hint={prefs.island ? 'On' : 'Off'} onPress={() => setShowIsland(true)} />}
      </View>
      {Platform.OS === 'android' && (
        <Card style={{ marginTop: spacing.md }}>
          <Text style={styles.appLabel}>Widget style</Text>
          <Text style={styles.appDesc}>Hold an empty spot on your home screen to add GoFit widgets.</Text>
          <View style={[styles.chipRow, { marginTop: spacing.md, marginBottom: 0 }]}>
            {([['dark', 'Dark'], ['light', 'Light'], ['clear', 'See-through']] as const).map(([key, label]) => (
              <Pressable key={key} haptic="select" onPress={() => updatePrefs({ widgetStyle: key })} style={[styles.chip, prefs.widgetStyle === key && styles.chipActive]}>
                <Text style={[styles.chipText, prefs.widgetStyle === key && styles.chipTextActive]}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </Card>
      )}

      <Text style={[styles.sectionTitle, { marginTop: spacing.xxl }]}>Updates</Text>
      <UpdateCard />

      <Text style={[styles.sectionTitle, { marginTop: spacing.lg }]}>Your data</Text>
      <CloudCard />
      <Card>
        <Text style={styles.appDesc}>Or keep a copy yourself. Save a backup file before you uninstall.</Text>
        <View style={styles.backupRow}>
          <Button title="Back up" variant="secondary" style={{ flex: 1 }} onPress={() => exportBackup().catch(() => toast('Couldn\'t create the backup'))} />
          <Button title="Restore" variant="secondary" style={{ flex: 1 }} onPress={restore} />
        </View>
      </Card>

      {/* Logout */}
      <Pressable
        haptic="none"
        onPress={() => confirm('Log out?', 'Your workouts and runs stay on this phone.', 'Log out', () => { logout(); router.replace('/(auth)/login'); })}
        style={styles.logoutBtn}
      >
        <Ionicons name="log-out-outline" size={20} color={colors.status.error} />
        <Text style={styles.logoutText}>Logout</Text>
      </Pressable>

      <View style={{ height: 90 }} />

      <Sheet visible={showIsland} onClose={() => setShowIsland(false)} title="Island"><IslandSettings /></Sheet>
      <Sheet visible={showReminders} onClose={() => setShowReminders(false)} title="Reminders"><ReminderSettings /></Sheet>

      {/* Edit Profile Modal */}
      <EditProfileModal
        visible={showEditProfile}
        onClose={() => setShowEditProfile(false)}
      />

      {/* Weight Log Modal */}
      <WeightLogModal
        visible={showWeightLog}
        onClose={() => setShowWeightLog(false)}
      />

      {/* Calculator Modals */}
      {showCalcModal && (
        <CalculatorModal
          type={showCalcModal}
          visible={true}
          onClose={() => setShowCalcModal(null)}
        />
      )}

      {/* Targets Modal */}
      <TargetsModal visible={showTargets} onClose={() => setShowTargets(false)} />

      {/* Body Measurements Modal */}
      <BodyMeasurementsModal visible={showMeasurements} onClose={() => setShowMeasurements(false)} />
    </ScrollView>
  );
}

function LinkRow({ icon, label, hint, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; hint?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.linkRow}>
      <Ionicons name={icon} size={20} color={colors.accent.greenLight} />
      <Text style={[styles.appLabel, { flex: 1 }]}>{label}</Text>
      {hint && <Text style={styles.appDesc}>{hint}</Text>}
      <Ionicons name="chevron-forward" size={16} color={colors.text.muted} />
    </Pressable>
  );
}

function EditProfileModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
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

function WeightLogModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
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

function CalculatorModal({ type, visible, onClose }: {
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

function TargetsModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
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

function BodyMeasurementsModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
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

function InputField({ label, value, onChange, numeric }: {
  label: string; value: string; onChange: (v: string) => void; numeric?: boolean;
}) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        style={styles.textInput}
        value={value}
        onChangeText={onChange}
        keyboardType={numeric ? 'decimal-pad' : 'default'}
        placeholderTextColor={colors.text.muted}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.primary },
  content: { padding: spacing.lg, paddingTop: 60 },
  screenTitle: {
    fontSize: fontSize.xxxl,
    fontWeight: fontWeight.bold,
    color: colors.text.primary,
    marginBottom: spacing.xxl,
  },
  profileCard: { marginBottom: spacing.lg },
  profileRow: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarText: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, color: '#fff' },
  profileInfo: { flex: 1 },
  profileName: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.text.primary },
  profileEmail: { fontSize: fontSize.sm, color: colors.text.muted },
  badgeRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg.elevated,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
    gap: 4,
  },
  badgeText: { fontSize: fontSize.xs, color: colors.text.muted },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xxl,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.bg.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  statIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  statValue: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.text.primary },
  statLabel: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  bodyCard: { marginBottom: spacing.xxl },
  bodyStatsRow: { flexDirection: 'row', justifyContent: 'space-around', marginTop: spacing.md },
  bodyStat: { alignItems: 'center' },
  bodyStatBig: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, color: colors.accent.green },
  bodyStatLabel: { fontSize: fontSize.sm, color: colors.text.muted, marginTop: 2 },
  bodyStatSub: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  toolsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.xxl,
  },
  toolCard: {
    width: '30%',
    backgroundColor: colors.bg.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.subtle,
    gap: spacing.sm,
  },
  toolLabel: { fontSize: fontSize.xs, color: colors.text.muted, textAlign: 'center' },
  weightCard: { marginBottom: spacing.sm },
  weightRow: { flexDirection: 'row', justifyContent: 'space-between' },
  weightDate: { fontSize: fontSize.sm, color: colors.text.muted },
  weightValue: { fontSize: fontSize.md, fontWeight: fontWeight.bold, color: colors.text.primary },
  backupRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, minHeight: 56, paddingHorizontal: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.bg.card, marginBottom: spacing.sm },
  weightRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  appCard: { flexDirection: 'row', alignItems: 'center' },
  appLabel: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  appDesc: { fontSize: fontSize.xs, color: colors.text.secondary, marginTop: 2 },
  invalid: { fontSize: fontSize.sm, color: colors.status.error },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    backgroundColor: colors.status.errorBg,
    borderRadius: radius.md,
    marginTop: spacing.lg,
  },
  logoutText: { fontSize: fontSize.md, color: colors.status.error, fontWeight: fontWeight.semibold },

  // Modal
  inputGroup: { marginBottom: spacing.md },
  inputLabel: { fontSize: fontSize.sm, color: colors.text.muted, marginBottom: spacing.xs },
  textInput: {
    backgroundColor: colors.bg.card,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    fontSize: fontSize.md,
    color: colors.text.primary,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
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

  // Body measurements
  measureCard: { marginBottom: spacing.lg },
  measureGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
  },
  measureItem: {
    width: '33.33%', alignItems: 'center',
    paddingVertical: spacing.md,
  },
  measureIconWrap: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xs,
  },
  measureValue: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.text.primary },
  measureLabel: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  measureHint: { fontSize: fontSize.sm, color: colors.text.muted, marginBottom: spacing.lg },
  measureFormRow: { flexDirection: 'row', gap: spacing.md },
  measureFormItem: { flex: 1 },
});
