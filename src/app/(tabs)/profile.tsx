import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable, TextInput, Modal, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useStore } from '../../lib/store';
import { Card, Button, ProgressRing } from '../../components/ui';
import { calcBMI, getBMICategory, calcBMR, calcTDEE, calc1RM } from '../../lib/calculators';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';

export default function ProfileScreen() {
  const profile = useStore((s) => s.profile);
  const updateProfile = useStore((s) => s.updateProfile);
  const measurements = useStore((s) => s.measurements);
  const addMeasurement = useStore((s) => s.addMeasurement);
  const workouts = useStore((s) => s.workouts);
  const runs = useStore((s) => s.runs);
  const streak = useStore((s) => s.streak);
  const personalRecords = useStore((s) => s.personalRecords);
  const logout = useStore((s) => s.logout);

  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showWeightLog, setShowWeightLog] = useState(false);
  const [showCalcModal, setShowCalcModal] = useState<'bmi' | 'bmr' | '1rm' | null>(null);
  const [showTargets, setShowTargets] = useState(false);

  const bmi = profile.currentWeight && profile.height
    ? calcBMI(profile.currentWeight, profile.height)
    : null;
  const bmr = profile.currentWeight && profile.height && profile.age && profile.gender
    ? calcBMR(profile.currentWeight, profile.height, profile.age, profile.gender)
    : null;
  const tdee = bmr && profile.activityLevel ? calcTDEE(bmr, profile.activityLevel) : null;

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
          { label: 'PRs', value: personalRecords.length.toString(), icon: 'trophy' as const, color: colors.status.warning },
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

      {/* Weight History */}
      {measurements.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Weight History</Text>
          {measurements.filter((m) => m.weight).slice(0, 5).map((m) => (
            <Card key={m.id} style={styles.weightCard}>
              <View style={styles.weightRow}>
                <Text style={styles.weightDate}>{m.date}</Text>
                <Text style={styles.weightValue}>{m.weight} kg</Text>
              </View>
            </Card>
          ))}
        </>
      )}

      {/* Logout */}
      <Pressable
        onPress={() => { logout(); router.replace('/(auth)/login'); }}
        style={styles.logoutBtn}
      >
        <Ionicons name="log-out-outline" size={20} color={colors.status.error} />
        <Text style={styles.logoutText}>Logout</Text>
      </Pressable>

      <View style={{ height: 40 }} />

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
    </ScrollView>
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

  const save = () => {
    updateProfile({
      name, age: parseInt(age) || undefined, height: parseFloat(height) || undefined,
      currentWeight: parseFloat(weight) || undefined, gender: gender as any,
      activityLevel: activity as any,
    });
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <ScrollView style={styles.modalScroll}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <Pressable onPress={onClose}>
                <Ionicons name="close" size={24} color={colors.text.primary} />
              </Pressable>
            </View>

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
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

function WeightLogModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const addMeasurement = useStore((s) => s.addMeasurement);
  const updateProfile = useStore((s) => s.updateProfile);
  const [weight, setWeight] = useState('');

  const save = () => {
    const w = parseFloat(weight);
    if (!w) return;
    addMeasurement({
      date: new Date().toISOString().split('T')[0],
      weight: w,
    });
    updateProfile({ currentWeight: w });
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Log Weight</Text>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={24} color={colors.text.primary} />
            </Pressable>
          </View>
          <InputField label="Weight (kg)" value={weight} onChange={setWeight} numeric />
          <Button title="Save" onPress={save} fullWidth style={{ marginTop: spacing.md }} />
        </View>
      </View>
    </Modal>
  );
}

function CalculatorModal({ type, visible, onClose }: {
  type: 'bmi' | 'bmr' | '1rm'; visible: boolean; onClose: () => void;
}) {
  const profile = useStore((s) => s.profile);
  const [w, setW] = useState(profile.currentWeight?.toString() || '');
  const [h, setH] = useState(profile.height?.toString() || '');
  const [age, setAge] = useState(profile.age?.toString() || '');
  const [reps, setReps] = useState('');
  const [result, setResult] = useState<string | null>(null);

  const calculate = () => {
    if (type === 'bmi') {
      const bmi = calcBMI(parseFloat(w), parseFloat(h));
      setResult(`BMI: ${bmi} (${getBMICategory(bmi)})`);
    } else if (type === 'bmr') {
      const bmr = calcBMR(parseFloat(w), parseFloat(h), parseInt(age), profile.gender || 'male');
      const tdee = calcTDEE(bmr, profile.activityLevel || 'moderate');
      setResult(`BMR: ${bmr} kcal/day\nTDEE: ${tdee} kcal/day`);
    } else {
      const orm = calc1RM(parseFloat(w), parseInt(reps));
      setResult(`Estimated 1RM: ${orm} kg`);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {type === 'bmi' ? 'BMI Calculator' : type === 'bmr' ? 'BMR/TDEE Calculator' : '1RM Calculator'}
            </Text>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={24} color={colors.text.primary} />
            </Pressable>
          </View>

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
        </View>
      </View>
    </Modal>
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

  const save = () => {
    updateProfile({
      calorieTarget: parseInt(cals) || 2200,
      proteinTarget: parseInt(protein) || 150,
      carbTarget: parseInt(carbs) || 250,
      fatTarget: parseInt(fat) || 70,
      waterTarget: parseInt(water) || 3000,
    });
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Daily Targets</Text>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={24} color={colors.text.primary} />
            </Pressable>
          </View>
          <InputField label="Calories (kcal)" value={cals} onChange={setCals} numeric />
          <InputField label="Protein (g)" value={protein} onChange={setProtein} numeric />
          <InputField label="Carbs (g)" value={carbs} onChange={setCarbs} numeric />
          <InputField label="Fat (g)" value={fat} onChange={setFat} numeric />
          <InputField label="Water (ml)" value={water} onChange={setWater} numeric />
          <Button title="Save Targets" onPress={save} fullWidth style={{ marginTop: spacing.md }} />
        </View>
      </View>
    </Modal>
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
        keyboardType={numeric ? 'numeric' : 'default'}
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
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalScroll: { maxHeight: '90%' },
  modalContent: {
    backgroundColor: colors.bg.primary,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  modalTitle: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.text.primary },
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
});
