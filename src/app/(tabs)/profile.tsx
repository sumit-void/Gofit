import { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useStore } from '../../lib/store';
import { Pressable } from '../../components/ui';
import { CloudCard } from '../../components/profile/CloudCard';
import { UpdateCard } from '../../components/profile/UpdateCard';
import { confirm } from '../../lib/feedback';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';
import { ProfileHeader } from '../../components/profile/ProfileHeader';
import { BodyStats } from '../../components/profile/BodyStats';
import { MeasurementHistory } from '../../components/profile/MeasurementHistory';
import { AppSettings } from '../../components/profile/AppSettings';
import { BackupCard } from '../../components/profile/BackupCard';
import { EditProfileModal } from '../../components/profile/EditProfile';
import { WeightLogModal } from '../../components/profile/WeightLog';
import { CalculatorModal } from '../../components/profile/Calculators';
import { TargetsModal } from '../../components/profile/Targets';
import { BodyMeasurementsModal } from '../../components/profile/Measurements';

export default function ProfileScreen() {
  const logout = useStore((s) => s.logout);

  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showWeightLog, setShowWeightLog] = useState(false);
  const [showCalcModal, setShowCalcModal] = useState<'bmi' | 'bmr' | '1rm' | null>(null);
  const [showTargets, setShowTargets] = useState(false);
  const [showMeasurements, setShowMeasurements] = useState(false);

  const requested = useStore((s) => s.weightRequested);
  useEffect(() => {
    if (!requested) return;
    useStore.setState({ weightRequested: false });
    setShowWeightLog(true);
  }, [requested]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.screenTitle}>Profile</Text>

      <ProfileHeader onEdit={() => setShowEditProfile(true)} />

      <BodyStats />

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

      <MeasurementHistory />

      <AppSettings />

      <Text style={[styles.sectionTitle, { marginTop: spacing.xxl }]}>Updates</Text>
      <UpdateCard />

      <Text style={[styles.sectionTitle, { marginTop: spacing.lg }]}>Your data</Text>
      <CloudCard />
      <BackupCard />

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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.primary },
  content: { padding: spacing.lg, paddingTop: 60 },
  screenTitle: {
    fontSize: fontSize.xxxl,
    fontWeight: fontWeight.bold,
    color: colors.text.primary,
    marginBottom: spacing.xxl,
  },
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
});
