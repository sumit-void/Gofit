import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { ActivityResult, useStore } from '../../lib/store';
import { Pressable } from '../../components/ui';
import { gymTemplates } from '../../data/templates';
import { confirm } from '../../lib/feedback';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';
import { CreateTemplateModal } from '../../components/gym/TemplateEditor';
import { WorkoutHistory } from '../../components/gym/WorkoutHistory';
import { ActiveWorkoutView } from '../../components/gym/ActiveWorkout';
import { WorkoutSheet } from '../../components/gym/WorkoutSheet';

export default function GymScreen() {
  const activeWorkout = useStore((s) => s.activeWorkout);
  const templates = useStore((s) => s.templates);
  const workouts = useStore((s) => s.workouts);
  const startWorkout = useStore((s) => s.startWorkout);
  const saveTemplate = useStore((s) => s.saveTemplate);

  const deleteTemplate = useStore((s) => s.deleteTemplate);
  const [showCreateTemplate, setShowCreateTemplate] = useState(false);
  const [result, setResult] = useState<ActivityResult | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const openWorkout = workouts.find((w) => w.id === (result?.id ?? detailId));

  const allTemplates = gymTemplates(templates);

  if (activeWorkout) {
    return <ActiveWorkoutView onFinished={setResult} />;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.screenTitle}>Gym</Text>

      {/* Quick Start */}
      <Pressable
        haptic="heavy"
        onPress={() => startWorkout('Quick Workout')}
        style={({ pressed }) => [pressed && { opacity: 0.9 }]}
      >
        <LinearGradient
          colors={[colors.accent.green, colors.accent.greenDark]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.quickStart}
        >
          <Ionicons name="flash" size={24} color="#fff" />
          <View style={{ marginLeft: spacing.md }}>
            <Text style={styles.quickStartTitle}>Start Empty Workout</Text>
            <Text style={styles.quickStartSub}>Add exercises as you go</Text>
          </View>
        </LinearGradient>
      </Pressable>

      {/* Templates */}
      <Text style={styles.sectionTitle}>Workout Templates</Text>
      <View style={styles.templateGrid}>
        {allTemplates.map((t) => (
          <Pressable
            key={t.id}
            haptic="heavy"
            onPress={() => startWorkout(t.name, t)}
            onLongPress={t.id.startsWith('custom_') ? () => confirm(`Delete ${t.name}?`, 'Past workouts are kept.', 'Delete', () => deleteTemplate(t.id)) : undefined}
            style={({ pressed }) => [styles.templateCard, pressed && { opacity: 0.85 }]}
          >
            <View style={[styles.templateIcon, { backgroundColor: t.color + '20' }]}>
              <Ionicons name="barbell" size={20} color={t.color} />
            </View>
            <Text style={styles.templateName}>{t.name}</Text>
            <Text style={styles.templateMeta}>{t.exercises.length} exercises</Text>
          </Pressable>
        ))}
        <Pressable
          onPress={() => setShowCreateTemplate(true)}
          style={({ pressed }) => [styles.templateCard, styles.createTemplateCard, pressed && { opacity: 0.85 }]}
        >
          <View style={[styles.templateIcon, { backgroundColor: colors.brand.blueBg }]}>
            <Ionicons name="add" size={24} color={colors.brand.blue} />
          </View>
          <Text style={[styles.templateName, { color: colors.brand.blue }]}>Create Custom</Text>
          <Text style={styles.templateMeta}>Build your own</Text>
        </Pressable>
      </View>

      <WorkoutHistory onOpen={setDetailId} />
      <View style={{ height: 90 }} />

      {openWorkout && (
        <WorkoutSheet
          workout={openWorkout} result={result}
          onClose={() => { setResult(null); setDetailId(null); }}
        />
      )}

      {/* Create Template Modal */}
      <CreateTemplateModal
        visible={showCreateTemplate}
        onClose={() => setShowCreateTemplate(false)}
        onSave={(tmpl) => { saveTemplate(tmpl); setShowCreateTemplate(false); }}
      />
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
  quickStart: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.xl,
    borderRadius: radius.lg,
    marginBottom: spacing.xxl,
  },
  quickStartTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: '#fff' },
  quickStartSub: { fontSize: fontSize.sm, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  templateGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.xxl,
  },
  templateCard: {
    width: '47%',
    backgroundColor: colors.bg.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  templateIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  templateName: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  templateMeta: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 4 },
  createTemplateCard: { borderStyle: 'dashed', borderWidth: 1, borderColor: colors.brand.blue + '40' },
});
