import React from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useStore } from '../../lib/store';
import { Card, ProgressRing, StatCard, RouteMap } from '../../components/ui';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';
import { formatDuration, formatPace } from '../../lib/calculators';
import { format } from 'date-fns';
import { RunSession, ActivityType } from '../../lib/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const PR_LABELS: Record<string, string> = {
  '1km': '1K', '5km': '5K', '10km': '10K',
  'half': 'Half', 'marathon': 'Marathon', 'longest': 'Longest',
};

const ACTIVITY_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  run: 'footsteps', walk: 'walk', hike: 'trail-sign', bike: 'bicycle',
};

export default function Dashboard() {
  const profile = useStore((s) => s.profile);
  const workouts = useStore((s) => s.workouts);
  const runs = useStore((s) => s.runs);
  const meals = useStore((s) => s.meals);
  const waterLog = useStore((s) => s.waterLog);
  const streak = useStore((s) => s.streak);
  const personalRecords = useStore((s) => s.personalRecords);
  const addWater = useStore((s) => s.addWater);
  const runningPRs = useStore((s) => s.runningPRs);
  const runAchievements = useStore((s) => s.runAchievements);
  const runGoals = useStore((s) => s.runGoals);

  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const todayMeals = meals[todayStr] || [];
  const todayWater = waterLog[todayStr] || 0;

  const totalCals = todayMeals.reduce((sum, m) => sum + m.foodItem.calories * m.servings, 0);
  const totalProtein = todayMeals.reduce((sum, m) => sum + m.foodItem.protein * m.servings, 0);
  const totalCarbs = todayMeals.reduce((sum, m) => sum + m.foodItem.carbs * m.servings, 0);
  const totalFat = todayMeals.reduce((sum, m) => sum + m.foodItem.fat * m.servings, 0);

  const thisWeekWorkouts = workouts.filter((w) => {
    const d = new Date(w.date);
    return d >= new Date(Date.now() - 7 * 86400000);
  }).length;

  const thisWeekRunsList = runs.filter((r) => {
    const d = new Date(r.date);
    return d >= new Date(Date.now() - 7 * 86400000);
  });
  const thisWeekRuns = thisWeekRunsList.length;
  const totalRunDistance = thisWeekRunsList.reduce((sum, r) => sum + r.distance, 0);
  const totalRunTime = thisWeekRunsList.reduce((sum, r) => sum + (r.activeDuration || r.duration), 0);

  const unlockedAchievements = runAchievements.filter((a) => a.unlockedAt);
  const nearAchievements = runAchievements
    .filter((a) => !a.unlockedAt && a.target > 0)
    .sort((a, b) => (b.progress / b.target) - (a.progress / a.target))
    .slice(0, 3);

  const activeGoal = runGoals.find((g) => g.type === 'weekly' && g.isActive);
  let goalProgress = 0;
  if (activeGoal) {
    if (activeGoal.metric === 'distance') goalProgress = totalRunDistance / activeGoal.target;
    else if (activeGoal.metric === 'count') goalProgress = thisWeekRuns / activeGoal.target;
    else goalProgress = totalRunTime / activeGoal.target;
  }

  const dayNames = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const latestRun = runs.length > 0 ? runs[0] : null;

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

      {/* Latest Run Card (Strava-style) */}
      {latestRun && (
        <Pressable onPress={() => router.push('/(tabs)/run')}>
          <LatestRunCard run={latestRun} />
        </Pressable>
      )}

      {/* Weekly Running Goal */}
      {activeGoal && (
        <Card style={styles.goalCard}>
          <View style={styles.goalHeader}>
            <View style={styles.goalLeft}>
              <View style={styles.goalIconWrap}>
                <Ionicons name="flag" size={16} color={colors.brand.blue} />
              </View>
              <View>
                <Text style={styles.goalTitle}>Weekly Goal</Text>
                <Text style={styles.goalSub}>
                  {activeGoal.metric === 'distance'
                    ? `${totalRunDistance.toFixed(1)} / ${activeGoal.target} km`
                    : activeGoal.metric === 'count'
                    ? `${thisWeekRuns} / ${activeGoal.target} runs`
                    : `${formatDuration(totalRunTime)} / ${formatDuration(activeGoal.target)}`}
                </Text>
              </View>
            </View>
            <Text style={styles.goalPct}>{Math.min(100, Math.round(goalProgress * 100))}%</Text>
          </View>
          <View style={styles.goalTrack}>
            <LinearGradient
              colors={goalProgress >= 1 ? [colors.accent.green, colors.accent.greenDark] : [colors.brand.blue, '#1D4ED8']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={[styles.goalFill, { width: `${Math.min(100, goalProgress * 100)}%` }]}
            />
          </View>
        </Card>
      )}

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

      {/* Running PRs */}
      {runningPRs.length > 0 && (
        <>
          <View style={styles.sectionHeader}>
            <Ionicons name="trophy" size={18} color={colors.status.warning} />
            <Text style={styles.sectionTitle}>Running PRs</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.prScroll}>
            {runningPRs.map((pr) => (
              <View key={pr.distance} style={styles.runPrCard}>
                <LinearGradient colors={['rgba(245,158,11,0.15)', 'rgba(245,158,11,0.05)']} style={styles.runPrGrad}>
                  <Ionicons name="trophy" size={20} color={colors.status.warning} />
                  <Text style={styles.runPrDist}>{PR_LABELS[pr.distance] || pr.distance}</Text>
                  <Text style={styles.runPrTime}>
                    {pr.distance === 'longest' ? `${pr.distanceKm.toFixed(1)} km` : formatDuration(pr.time)}
                  </Text>
                  <Text style={styles.runPrPace}>
                    {pr.distance === 'longest' ? formatDuration(pr.time) : `${formatPace(pr.pace)}/km`}
                  </Text>
                </LinearGradient>
              </View>
            ))}
          </ScrollView>
        </>
      )}

      {/* Achievements Progress */}
      {runAchievements.length > 0 && (
        <>
          <View style={styles.sectionHeader}>
            <Ionicons name="ribbon" size={18} color="#8B5CF6" />
            <Text style={styles.sectionTitle}>Achievements</Text>
            <Pressable onPress={() => router.push('/(tabs)/run')} style={styles.seeAllBtn}>
              <Text style={styles.seeAllText}>See All</Text>
              <Ionicons name="chevron-forward" size={14} color={colors.brand.blue} />
            </Pressable>
          </View>

          {/* Unlocked badges */}
          {unlockedAchievements.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.badgeScroll}>
              {unlockedAchievements.slice(0, 8).map((a) => (
                <View key={a.id} style={styles.badgeCard}>
                  <LinearGradient colors={[colors.status.warning, '#D97706']} style={styles.badgeIcon}>
                    <Ionicons name={a.icon as keyof typeof Ionicons.glyphMap} size={20} color="#fff" />
                  </LinearGradient>
                  <Text style={styles.badgeTitle} numberOfLines={1}>{a.title}</Text>
                </View>
              ))}
            </ScrollView>
          )}

          {/* Near achievements */}
          {nearAchievements.length > 0 && (
            <Card style={styles.nearCard}>
              <Text style={styles.nearTitle}>Almost There</Text>
              {nearAchievements.map((a) => {
                const pct = Math.min(1, a.progress / a.target);
                return (
                  <View key={a.id} style={styles.nearRow}>
                    <View style={styles.nearIconWrap}>
                      <Ionicons name={a.icon as keyof typeof Ionicons.glyphMap} size={16} color={colors.text.muted} />
                    </View>
                    <View style={styles.nearInfo}>
                      <View style={styles.nearTop}>
                        <Text style={styles.nearName}>{a.title}</Text>
                        <Text style={styles.nearPct}>{Math.round(pct * 100)}%</Text>
                      </View>
                      <View style={styles.nearTrack}>
                        <View style={[styles.nearFill, { width: `${pct * 100}%` }]} />
                      </View>
                    </View>
                  </View>
                );
              })}
            </Card>
          )}
        </>
      )}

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

      {/* Personal Records (Gym) */}
      {personalRecords.length > 0 && (
        <>
          <View style={styles.sectionHeader}>
            <Ionicons name="barbell" size={18} color={colors.accent.green} />
            <Text style={styles.sectionTitle}>Gym PRs</Text>
          </View>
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

      {/* Recent Runs */}
      {runs.length > 1 && (
        <>
          <Text style={styles.sectionTitle}>Recent Runs</Text>
          {runs.slice(1, 4).map((r) => (
            <Pressable key={r.id} onPress={() => router.push('/(tabs)/run')}>
              <Card style={styles.recentCard}>
                <View style={styles.recentRow}>
                  <View style={[styles.recentIcon, { backgroundColor: colors.brand.blueBg }]}>
                    <Ionicons name={ACTIVITY_ICONS[r.activityType || 'run'] || 'footsteps'} size={18} color={colors.brand.blue} />
                  </View>
                  <View style={styles.recentInfo}>
                    <Text style={styles.recentName}>
                      {r.distance.toFixed(2)} km {getActivityLabel(r.activityType)}
                    </Text>
                    <Text style={styles.recentMeta}>
                      {formatDuration(r.activeDuration || r.duration)} &middot; {formatPace(r.avgPace)}/km &middot; {formatRunDate(r.date)}
                    </Text>
                  </View>
                  {r.perceivedEffort && (
                    <View style={[styles.ratingBadge, { backgroundColor: getEffortColor(r.perceivedEffort) + '20' }]}>
                      <Ionicons name="heart" size={12} color={getEffortColor(r.perceivedEffort)} />
                      <Text style={[styles.ratingText, { color: getEffortColor(r.perceivedEffort) }]}>{r.perceivedEffort}</Text>
                    </View>
                  )}
                </View>
              </Card>
            </Pressable>
          ))}
        </>
      )}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

// ===== LATEST RUN CARD (STRAVA STYLE) =====
function LatestRunCard({ run }: { run: RunSession }) {
  return (
    <Card style={styles.latestRunCard}>
      <View style={styles.latestRunHeader}>
        <View style={styles.latestRunLeft}>
          <View style={styles.latestRunIconWrap}>
            <Ionicons name={ACTIVITY_ICONS[run.activityType || 'run'] || 'footsteps'} size={20} color={colors.brand.blue} />
          </View>
          <View>
            <Text style={styles.latestRunTitle}>Latest {getActivityLabel(run.activityType)}</Text>
            <Text style={styles.latestRunDate}>{formatRunDate(run.date)}</Text>
          </View>
        </View>
        {run.perceivedEffort && (
          <View style={[styles.effortBadge, { backgroundColor: getEffortColor(run.perceivedEffort) + '20' }]}>
            <Ionicons name="heart" size={12} color={getEffortColor(run.perceivedEffort)} />
            <Text style={[styles.effortBadgeText, { color: getEffortColor(run.perceivedEffort) }]}>{run.perceivedEffort}/10</Text>
          </View>
        )}
      </View>

      {/* Stats Row */}
      <View style={styles.latestStatsRow}>
        <View style={styles.latestStat}>
          <Text style={styles.latestStatValue}>{run.distance.toFixed(2)}</Text>
          <Text style={styles.latestStatUnit}>km</Text>
        </View>
        <View style={styles.latestDivider} />
        <View style={styles.latestStat}>
          <Text style={styles.latestStatValue}>{formatDuration(run.activeDuration || run.duration)}</Text>
          <Text style={styles.latestStatUnit}>time</Text>
        </View>
        <View style={styles.latestDivider} />
        <View style={styles.latestStat}>
          <Text style={styles.latestStatValue}>{formatPace(run.avgPace)}</Text>
          <Text style={styles.latestStatUnit}>avg pace</Text>
        </View>
      </View>

      {/* Mini detail row */}
      <View style={styles.latestDetailRow}>
        <View style={styles.latestDetail}>
          <Ionicons name="flame-outline" size={13} color={colors.status.warning} />
          <Text style={styles.latestDetailText}>{run.calories} cal</Text>
        </View>
        <View style={styles.latestDetail}>
          <Ionicons name="speedometer-outline" size={13} color={colors.brand.blue} />
          <Text style={styles.latestDetailText}>{run.avgSpeed.toFixed(1)} km/h</Text>
        </View>
        {(run.elevationGain || 0) > 0 && (
          <View style={styles.latestDetail}>
            <Ionicons name="trending-up" size={13} color={colors.accent.green} />
            <Text style={styles.latestDetailText}>{(run.elevationGain || 0).toFixed(0)}m</Text>
          </View>
        )}
      </View>

      {/* Mini Route Map */}
      {run.route.length > 2 && (
        <View style={styles.latestMapWrap}>
          <RouteMap
            route={run.route}
            width={SCREEN_WIDTH - spacing.lg * 4}
            height={80}
            strokeColor={colors.brand.blue}
            strokeWidth={2}
            showDots padding={8}
          />
        </View>
      )}

      {/* Split highlights */}
      {run.splits.length > 0 && (
        <View style={styles.splitHighlights}>
          {run.splits.slice(0, 5).map((split, i) => {
            const best = Math.min(...run.splits.map((s) => s.pace));
            const isBest = split.pace === best && run.splits.length > 1;
            return (
              <View key={i} style={[styles.splitChip, isBest && styles.splitChipBest]}>
                <Text style={[styles.splitChipKm, isBest && { color: colors.accent.green }]}>K{split.km}</Text>
                <Text style={[styles.splitChipPace, isBest && { color: colors.accent.green }]}>{formatPace(split.pace)}</Text>
              </View>
            );
          })}
          {run.splits.length > 5 && (
            <View style={styles.splitChip}>
              <Text style={styles.splitChipKm}>+{run.splits.length - 5}</Text>
            </View>
          )}
        </View>
      )}

      <View style={styles.latestViewMore}>
        <Text style={styles.latestViewMoreText}>View details</Text>
        <Ionicons name="chevron-forward" size={14} color={colors.brand.blue} />
      </View>
    </Card>
  );
}

// ===== HELPER COMPONENTS =====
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

function getActivityLabel(type?: ActivityType): string {
  if (type === 'walk') return 'Walk';
  if (type === 'hike') return 'Hike';
  if (type === 'bike') return 'Ride';
  return 'Run';
}

function getEffortColor(effort: number): string {
  if (effort <= 3) return colors.accent.green;
  if (effort <= 5) return colors.brand.blue;
  if (effort <= 7) return colors.status.warning;
  return colors.status.error;
}

function formatRunDate(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// ===== STYLES =====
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
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: spacing.xxl,
  },
  greeting: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, color: colors.text.primary },
  date: { fontSize: fontSize.md, color: colors.text.muted, marginTop: 2 },
  streakBadge: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    borderRadius: radius.full, gap: 4,
  },
  streakText: { color: '#fff', fontWeight: fontWeight.bold, fontSize: fontSize.md },
  weekCard: { marginBottom: spacing.lg },
  sectionTitle: {
    fontSize: fontSize.lg, fontWeight: fontWeight.semibold,
    color: colors.text.primary, marginBottom: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    marginBottom: spacing.md,
  },
  seeAllBtn: { flexDirection: 'row', alignItems: 'center', marginLeft: 'auto', gap: 2 },
  seeAllText: { fontSize: fontSize.sm, color: colors.brand.blue },
  weekDots: { flexDirection: 'row', justifyContent: 'space-around', marginTop: spacing.sm },
  dotColumn: { alignItems: 'center' },
  dot: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.bg.elevated, marginBottom: 4 },
  dotActive: { backgroundColor: colors.accent.green },
  dayLabel: { fontSize: fontSize.xs, color: colors.text.muted },
  dayLabelActive: { color: colors.accent.green },

  // Latest Run (Strava-style)
  latestRunCard: { marginBottom: spacing.lg },
  latestRunHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  latestRunLeft: { flexDirection: 'row', alignItems: 'center' },
  latestRunIconWrap: {
    width: 40, height: 40, borderRadius: radius.sm,
    backgroundColor: colors.brand.blueBg, alignItems: 'center', justifyContent: 'center',
    marginRight: spacing.md,
  },
  latestRunTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  latestRunDate: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  effortBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.full,
  },
  effortBadgeText: { fontSize: fontSize.xs, fontWeight: fontWeight.bold },
  latestStatsRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.bg.elevated, borderRadius: radius.md,
    padding: spacing.lg, marginBottom: spacing.md,
  },
  latestStat: { flex: 1, alignItems: 'center' },
  latestStatValue: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.text.primary },
  latestStatUnit: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  latestDivider: { width: 1, height: 32, backgroundColor: colors.border.subtle },
  latestDetailRow: { flexDirection: 'row', gap: spacing.lg, marginBottom: spacing.md },
  latestDetail: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  latestDetailText: { fontSize: fontSize.xs, color: colors.text.muted },
  latestMapWrap: {
    backgroundColor: colors.bg.elevated, borderRadius: radius.sm,
    overflow: 'hidden', marginBottom: spacing.sm,
  },
  splitHighlights: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md },
  splitChip: {
    backgroundColor: colors.bg.elevated, borderRadius: radius.sm,
    paddingHorizontal: spacing.sm, paddingVertical: 4,
    alignItems: 'center',
  },
  splitChipBest: { backgroundColor: colors.accent.greenBg },
  splitChipKm: { fontSize: 9, color: colors.text.muted, fontWeight: fontWeight.bold },
  splitChipPace: { fontSize: fontSize.xs, color: colors.text.primary, fontWeight: fontWeight.medium },
  latestViewMore: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingTop: spacing.sm },
  latestViewMoreText: { fontSize: fontSize.sm, color: colors.brand.blue },

  // Weekly Goal
  goalCard: { marginBottom: spacing.lg },
  goalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  goalLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  goalIconWrap: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: colors.brand.blueBg, alignItems: 'center', justifyContent: 'center',
    marginRight: spacing.md,
  },
  goalTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  goalSub: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  goalPct: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.brand.blue },
  goalTrack: { height: 6, backgroundColor: colors.bg.elevated, borderRadius: 3, overflow: 'hidden' },
  goalFill: { height: '100%', borderRadius: 3 },

  // Running PRs
  prScroll: { marginBottom: spacing.xl },
  runPrCard: { marginRight: spacing.md, width: 110 },
  runPrGrad: { borderRadius: radius.lg, padding: spacing.md, alignItems: 'center', gap: spacing.xs },
  runPrDist: { fontSize: fontSize.sm, fontWeight: fontWeight.bold, color: colors.text.primary },
  runPrTime: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.status.warning },
  runPrPace: { fontSize: 10, color: colors.text.muted },

  // Achievements
  badgeScroll: { marginBottom: spacing.md },
  badgeCard: { width: 72, alignItems: 'center', marginRight: spacing.md },
  badgeIcon: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xs,
  },
  badgeTitle: { fontSize: 9, color: colors.text.muted, textAlign: 'center' },
  nearCard: { marginBottom: spacing.xl },
  nearTitle: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.text.muted, marginBottom: spacing.md },
  nearRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  nearIconWrap: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: colors.bg.elevated, alignItems: 'center', justifyContent: 'center',
    marginRight: spacing.md,
  },
  nearInfo: { flex: 1 },
  nearTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  nearName: { fontSize: fontSize.sm, fontWeight: fontWeight.medium, color: colors.text.primary },
  nearPct: { fontSize: fontSize.xs, fontWeight: fontWeight.bold, color: colors.brand.blue },
  nearTrack: { height: 3, backgroundColor: colors.bg.elevated, borderRadius: 2, overflow: 'hidden' },
  nearFill: { height: '100%', backgroundColor: colors.brand.blue, borderRadius: 2 },

  nutritionCard: { marginBottom: spacing.lg },
  nutritionRow: { flexDirection: 'row', alignItems: 'center' },
  macroColumn: { flex: 1, marginLeft: spacing.xl },
  waterCard: { marginBottom: spacing.lg },
  waterHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: spacing.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  waterTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  waterValue: { fontSize: fontSize.md, fontWeight: fontWeight.bold, color: colors.brand.blue },
  waterTarget: { color: colors.text.muted, fontWeight: fontWeight.normal },
  waterTrack: {
    height: 8, backgroundColor: colors.bg.elevated,
    borderRadius: radius.full, overflow: 'hidden', marginBottom: spacing.md,
  },
  waterFill: { height: '100%', backgroundColor: colors.brand.blue, borderRadius: radius.full },
  waterButtons: { flexDirection: 'row', gap: spacing.sm },
  waterBtn: {
    flex: 1, paddingVertical: spacing.sm,
    backgroundColor: colors.brand.blueBg, borderRadius: radius.sm, alignItems: 'center',
  },
  waterBtnPressed: { opacity: 0.7 },
  waterBtnText: { color: colors.brand.blue, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  statsGrid: { flexDirection: 'row', marginBottom: spacing.xxl },
  quickActions: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.xxl },
  quickAction: { alignItems: 'center', flex: 1 },
  quickIcon: {
    width: 56, height: 56, borderRadius: radius.lg,
    alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm,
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
    width: 40, height: 40, borderRadius: radius.sm,
    alignItems: 'center', justifyContent: 'center', marginRight: spacing.md,
  },
  recentInfo: { flex: 1 },
  recentName: { fontSize: fontSize.md, fontWeight: fontWeight.medium, color: colors.text.primary },
  recentMeta: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  ratingBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.status.warningBg,
    paddingHorizontal: spacing.sm, paddingVertical: 3,
    borderRadius: radius.full, gap: 3,
  },
  ratingText: { fontSize: fontSize.xs, color: colors.status.warning, fontWeight: fontWeight.semibold },
});
