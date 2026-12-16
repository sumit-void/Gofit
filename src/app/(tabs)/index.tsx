import React from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useStore } from '../../lib/store';
import { Card, ProgressRing, StatCard } from '../../components/ui';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';
import { format } from 'date-fns';

export default function Dashboard() {
  const profile = useStore((s) => s.profile);
  const workouts = useStore((s) => s.workouts);
  const runs = useStore((s) => s.runs);
  const meals = useStore((s) => s.meals);
  const waterLog = useStore((s) => s.waterLog);
  const streak = useStore((s) => s.streak);
  const personalRecords = useStore((s) => s.personalRecords);
  const addWater = useStore((s) => s.addWater);

  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const todayMeals = meals[todayStr] || [];
  const todayWater = waterLog[todayStr] || 0;

  const totalCals = todayMeals.reduce((sum, m) => sum + m.foodItem.calories * m.servings, 0);
  const totalProtein = todayMeals.reduce((sum, m) => sum + m.foodItem.protein * m.servings, 0);
  const totalCarbs = todayMeals.reduce((sum, m) => sum + m.foodItem.carbs * m.servings, 0);
  const totalFat = todayMeals.reduce((sum, m) => sum + m.foodItem.fat * m.servings, 0);

  const thisWeekWorkouts = workouts.filter((w) => {
    const d = new Date(w.date);
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 86400000);
    return d >= weekAgo;
  }).length;

  const thisWeekRuns = runs.filter((r) => {
    const d = new Date(r.date);
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 86400000);
    return d >= weekAgo;
  }).length;

  const thisWeekRunsList = runs.filter((r) => {
    const d = new Date(r.date);
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 86400000);
    return d >= weekAgo;
  });
  const totalRunDistance = thisWeekRunsList.reduce((sum, r) => sum + r.distance, 0);

  const dayNames = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>
            {getGreeting()}, {profile.name.split(' ')[0]}
          </Text>
          <Text style={styles.date}>{format(new Date(), 'EEEE, MMM d')}</Text>
        </View>
        <LinearGradient
          colors={[colors.accent.green, colors.accent.greenDark]}
          style={styles.streakBadge}
        >
          <Ionicons name="flame" size={16} color="#fff" />
          <Text style={styles.streakText}>{streak.currentStreak}</Text>
        </LinearGradient>
      </View>

      {/* Weekly Activity Dots */}
      <Card style={styles.weekCard}>
        <Text style={styles.sectionTitle}>This Week</Text>
        <View style={styles.weekDots}>
          {dayNames.map((day, i) => (
            <View key={i} style={styles.dotColumn}>
              <View
                style={[
                  styles.dot,
                  streak.weekActivity[i] && styles.dotActive,
                ]}
              />
              <Text style={[styles.dayLabel, streak.weekActivity[i] && styles.dayLabelActive]}>
                {day}
              </Text>
            </View>
          ))}
        </View>
      </Card>

      {/* Calorie Ring + Macros */}
      <Card style={styles.nutritionCard}>
        <View style={styles.nutritionRow}>
          <ProgressRing
            progress={profile.calorieTarget > 0 ? totalCals / profile.calorieTarget : 0}
            size={120}
            strokeWidth={10}
            color={colors.accent.green}
            value={`${Math.round(totalCals)}`}
            label="kcal"
            sublabel={`of ${profile.calorieTarget}`}
          />
          <View style={styles.macroColumn}>
            <MacroMini label="Protein" current={totalProtein} target={profile.proteinTarget} color={colors.macro.protein} />
            <MacroMini label="Carbs" current={totalCarbs} target={profile.carbTarget} color={colors.macro.carbs} />
            <MacroMini label="Fat" current={totalFat} target={profile.fatTarget} color={colors.macro.fat} />
          </View>
        </View>
      </Card>

      {/* Water Tracker */}
      <Card style={styles.waterCard}>
        <View style={styles.waterHeader}>
          <View style={styles.row}>
            <Ionicons name="water" size={20} color={colors.brand.blue} />
            <Text style={styles.waterTitle}>Water</Text>
          </View>
          <Text style={styles.waterValue}>
            {(todayWater / 1000).toFixed(1)}L
            <Text style={styles.waterTarget}> / {(profile.waterTarget / 1000).toFixed(1)}L</Text>
          </Text>
        </View>
        <View style={styles.waterTrack}>
          <View
            style={[
              styles.waterFill,
              { width: `${Math.min((todayWater / profile.waterTarget) * 100, 100)}%` },
            ]}
          />
        </View>
        <View style={styles.waterButtons}>
          {[150, 250, 500].map((ml) => (
            <Pressable
              key={ml}
              onPress={() => addWater(ml)}
              style={({ pressed }) => [styles.waterBtn, pressed && styles.waterBtnPressed]}
            >
              <Text style={styles.waterBtnText}>+{ml}ml</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      {/* Stats Grid */}
      <View style={styles.statsGrid}>
        <StatCard
          title="Workouts"
          value={thisWeekWorkouts.toString()}
          subtitle="this week"
          icon="barbell"
          color={colors.accent.green}
          gradient={colors.gradient.green}
        />
        <View style={{ width: spacing.md }} />
        <StatCard
          title="Runs"
          value={thisWeekRuns.toString()}
          subtitle={`${totalRunDistance.toFixed(1)} km`}
          icon="footsteps"
          color={colors.brand.blue}
          gradient={colors.gradient.blue}
        />
      </View>

      {/* Quick Actions */}
      <Text style={styles.sectionTitle}>Quick Start</Text>
      <View style={styles.quickActions}>
        <QuickAction
          icon="barbell"
          label="Workout"
          color={colors.accent.green}
          onPress={() => router.push('/(tabs)/gym')}
        />
        <QuickAction
          icon="footsteps"
          label="Run"
          color={colors.brand.blue}
          onPress={() => router.push('/(tabs)/run')}
        />
        <QuickAction
          icon="restaurant"
          label="Log Meal"
          color={colors.status.warning}
          onPress={() => router.push('/(tabs)/nutrition')}
        />
        <QuickAction
          icon="barcode"
          label="Scan"
          color={colors.status.info}
          onPress={() => router.push('/food/barcode')}
        />
      </View>

      {/* Personal Records */}
      {personalRecords.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Personal Records</Text>
          {personalRecords.slice(0, 5).map((pr) => (
            <Card key={pr.exerciseId} style={styles.prCard}>
              <View style={styles.prRow}>
                <View>
                  <Text style={styles.prName}>{pr.exerciseName}</Text>
                  <Text style={styles.prDate}>{pr.date}</Text>
                </View>
                <View style={styles.prValues}>
                  <Text style={styles.prWeight}>{pr.weight}kg x {pr.reps}</Text>
                  <Text style={styles.prEstimate}>~{pr.estimated1RM}kg 1RM</Text>
                </View>
              </View>
            </Card>
          ))}
        </>
      )}

      {/* Recent Workouts */}
      {workouts.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Recent Workouts</Text>
          {workouts.slice(0, 3).map((w) => (
            <Card key={w.id} style={styles.recentCard}>
              <View style={styles.recentRow}>
                <View style={[styles.recentIcon, { backgroundColor: colors.accent.greenBg }]}>
                  <Ionicons name="barbell" size={18} color={colors.accent.green} />
                </View>
                <View style={styles.recentInfo}>
                  <Text style={styles.recentName}>{w.name}</Text>
                  <Text style={styles.recentMeta}>
                    {w.exercises.length} exercises &middot; {w.date}
                  </Text>
                </View>
                {w.rating && (
                  <View style={styles.ratingBadge}>
                    <Ionicons name="star" size={12} color={colors.status.warning} />
                    <Text style={styles.ratingText}>{w.rating}</Text>
                  </View>
                )}
              </View>
            </Card>
          ))}
        </>
      )}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

function MacroMini({ label, current, target, color }: { label: string; current: number; target: number; color: string }) {
  const pct = target > 0 ? Math.min(current / target, 1) : 0;
  return (
    <View style={miniStyles.container}>
      <View style={miniStyles.header}>
        <View style={[miniStyles.dot, { backgroundColor: color }]} />
        <Text style={miniStyles.label}>{label}</Text>
        <Text style={miniStyles.value}>{Math.round(current)}g</Text>
      </View>
      <View style={miniStyles.track}>
        <View style={[miniStyles.fill, { width: `${pct * 100}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

function QuickAction({ icon, label, color, onPress }: {
  icon: keyof typeof Ionicons.glyphMap; label: string; color: string; onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.quickAction, pressed && { opacity: 0.8, transform: [{ scale: 0.95 }] }]}
    >
      <View style={[styles.quickIcon, { backgroundColor: color + '20' }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={styles.quickLabel}>{label}</Text>
    </Pressable>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

const miniStyles = StyleSheet.create({
  container: { marginBottom: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  dot: { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
  label: { flex: 1, fontSize: fontSize.sm, color: colors.text.muted },
  value: { fontSize: fontSize.sm, color: colors.text.primary, fontWeight: fontWeight.medium },
  track: { height: 4, backgroundColor: colors.bg.elevated, borderRadius: 2, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 2 },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.primary },
  content: { padding: spacing.lg, paddingTop: 60 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xxl,
  },
  greeting: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, color: colors.text.primary },
  date: { fontSize: fontSize.md, color: colors.text.muted, marginTop: 2 },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    gap: 4,
  },
  streakText: { color: '#fff', fontWeight: fontWeight.bold, fontSize: fontSize.md },
  weekCard: { marginBottom: spacing.lg },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  weekDots: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: spacing.sm,
  },
  dotColumn: { alignItems: 'center' },
  dot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.bg.elevated,
    marginBottom: 4,
  },
  dotActive: { backgroundColor: colors.accent.green },
  dayLabel: { fontSize: fontSize.xs, color: colors.text.muted },
  dayLabelActive: { color: colors.accent.green },
  nutritionCard: { marginBottom: spacing.lg },
  nutritionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  macroColumn: { flex: 1, marginLeft: spacing.xl },
  waterCard: { marginBottom: spacing.lg },
  waterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  waterTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  waterValue: { fontSize: fontSize.md, fontWeight: fontWeight.bold, color: colors.brand.blue },
  waterTarget: { color: colors.text.muted, fontWeight: fontWeight.normal },
  waterTrack: {
    height: 8,
    backgroundColor: colors.bg.elevated,
    borderRadius: radius.full,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  waterFill: {
    height: '100%',
    backgroundColor: colors.brand.blue,
    borderRadius: radius.full,
  },
  waterButtons: { flexDirection: 'row', gap: spacing.sm },
  waterBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    backgroundColor: colors.brand.blueBg,
    borderRadius: radius.sm,
    alignItems: 'center',
  },
  waterBtnPressed: { opacity: 0.7 },
  waterBtnText: { color: colors.brand.blue, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  statsGrid: {
    flexDirection: 'row',
    marginBottom: spacing.xxl,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xxl,
  },
  quickAction: { alignItems: 'center', flex: 1 },
  quickIcon: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  quickLabel: { fontSize: fontSize.xs, color: colors.text.muted },
  prCard: { marginBottom: spacing.sm },
  prRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  prName: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  prDate: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  prValues: { alignItems: 'flex-end' },
  prWeight: { fontSize: fontSize.md, fontWeight: fontWeight.bold, color: colors.accent.green },
  prEstimate: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  recentCard: { marginBottom: spacing.sm },
  recentRow: { flexDirection: 'row', alignItems: 'center' },
  recentIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  recentInfo: { flex: 1 },
  recentName: { fontSize: fontSize.md, fontWeight: fontWeight.medium, color: colors.text.primary },
  recentMeta: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.status.warningBg,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
    gap: 3,
  },
  ratingText: { fontSize: fontSize.xs, color: colors.status.warning, fontWeight: fontWeight.semibold },
});
