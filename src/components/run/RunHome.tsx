import { useCallback, useState } from 'react';
import { Linking, Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import { Card, MapExplorer, ModeSwitch, Pressable, RouteMap } from '../ui';
import { RunOptions } from '../coach/RunOptions';
import { IntervalPicker } from './IntervalPicker';
import { activityNoun, ACTIVITY_TYPES, RUN_TYPES } from '../../lib/activities';
import { formatDuration, formatPace } from '../../lib/calculators';
import { useToday, weekStartKey } from '../../lib/dates';
import { goalProgress, goalText, runTotals, RunTotals } from '../../lib/week';
import { flatten } from '../../lib/intervals';
import { locateMe } from '../../lib/runTracking';
import { useStore } from '../../lib/store';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';
import { ActivityType, RoutePoint, RunGoal, RunSession, RunType } from '../../lib/types';
import { RunHistory } from './RunHistory';
import { TrainingCalendar, WeekStat } from './TrainingCalendar';

export const PROBLEMS = {
  denied: ['Location is off for GoFit', 'Allow location so your route, distance and pace can be recorded.'],
  approximate: ['Precise location needed', 'GoFit only has your approximate location. Turn on "Use precise location" to record distance.'],
  'services-off': ['Turn on location', 'GPS is switched off on this phone. Turn it on and try again.'],
} as const;

export function RunHomeTab({ selectedType, setSelectedType, selectedActivity, setSelectedActivity, handleStartRun, beginIntervals, starting, problem, setShowDetail }: {
  selectedType: RunType; setSelectedType: (t: RunType) => void;
  selectedActivity: ActivityType; setSelectedActivity: (a: ActivityType) => void;
  handleStartRun: () => void; beginIntervals: () => void; starting: boolean; problem: keyof typeof PROBLEMS | null; setShowDetail: (r: RunSession) => void;
}) {
  const { width } = useWindowDimensions();
  const today = useToday();
  const runs = useStore((s) => s.runs);
  const runGoals = useStore((s) => s.runGoals);

  const advanced = useStore((s) => s.runSettings.advanced);
  const [here, setHere] = useState<RoutePoint[]>([]);
  const [explore, setExplore] = useState(false);
  const [showIntervals, setShowIntervals] = useState(false);
  useFocusEffect(useCallback(() => {
    let live = true;
    locateMe().then((p) => {
      if (live && p) setHere([{ latitude: p.latitude, longitude: p.longitude, timestamp: 0 }]);
    }).catch(() => {});
    return () => { live = false; };
  }, []));

  const all = runTotals(runs, '');
  const paces = runs.filter((r) => r.activityType === 'run' && r.distance >= 1 && r.avgPace > 0).map((r) => r.avgPace);
  const bestPace = paces.length ? Math.min(...paces) : 0;

  const week = runTotals(runs, weekStartKey(today));
  const weeklyGoal = runGoals.find((g) => g.type === 'weekly' && g.isActive);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.screenTitle}>Run</Text>

      {/* Activity Type Selector */}
      <View style={styles.activityRow}>
        {ACTIVITY_TYPES.map((a) => (
          <Pressable
            key={a.key}
            haptic="select" onPress={() => setSelectedActivity(a.key)}
            style={[styles.activityBtn, selectedActivity === a.key && styles.activityBtnActive]}
          >
            <Ionicons name={a.icon} size={18} color={selectedActivity === a.key ? '#fff' : colors.text.muted} />
            <Text style={[styles.activityBtnText, selectedActivity === a.key && styles.activityBtnTextActive]}>
              {a.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Start */}
      <View style={styles.startCard}>
        {here.length > 0 ? (
          <Pressable onPress={() => setExplore(true)} accessibilityLabel="Open map" style={StyleSheet.absoluteFill}>
            <RouteMap route={here} width={width - spacing.lg * 2} height={300} follow rounded={0} />
          </Pressable>
        ) : (
          <LinearGradient colors={['#16264A', '#101319']} style={StyleSheet.absoluteFill} />
        )}
        <LinearGradient colors={['transparent', 'rgba(9,9,11,0.92)']} style={styles.startShade} pointerEvents="none" />
        <Pressable onPress={handleStartRun} haptic="heavy" style={styles.startBtn} accessibilityLabel={`Start ${activityNoun(selectedActivity)}`}>
          <Ionicons name="play" size={24} color="#fff" />
          <Text style={styles.startTitle}>{starting ? 'Finding GPS…' : `Start ${activityNoun(selectedActivity)}`}</Text>
        </Pressable>
      </View>
      {explore && <MapExplorer route={here} live onClose={() => setExplore(false)} />}

      {selectedActivity === 'run' && !problem && (
        <>
          <Text style={styles.sectionTitle}>Your coach suggests</Text>
          <RunOptions onlyBest={!advanced} />
        </>
      )}

      {selectedActivity === 'run' && (
        <Pressable onPress={() => setShowIntervals(true)} style={styles.intervalBtn}>
          <Ionicons name="pulse" size={20} color={colors.brand.blueLight} />
          <View style={{ flex: 1 }}>
            <Text style={styles.settingName}>Guided intervals</Text>
            <Text style={styles.settingDesc}>Your phone buzzes when to speed up and slow down</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.text.muted} />
        </Pressable>
      )}
      <IntervalPicker
        visible={showIntervals} onClose={() => setShowIntervals(false)}
        onStart={(w) => { setShowIntervals(false); useStore.setState({ intervalPlan: flatten(w), runPlan: null }); setSelectedType('interval'); beginIntervals(); }}
      />

      {problem && (
        <View style={styles.problem}>
          <Ionicons name="location" size={20} color={colors.status.warning} />
          <View style={{ flex: 1 }}>
            <Text style={styles.problemTitle}>{PROBLEMS[problem][0]}</Text>
            <Text style={styles.problemText}>{PROBLEMS[problem][1]}</Text>
          </View>
          {Platform.OS !== 'web' && (
            <Pressable onPress={() => Linking.openSettings()} style={styles.problemBtn}>
              <Text style={styles.problemBtnText}>Settings</Text>
            </Pressable>
          )}
        </View>
      )}

      {/* Run Type Selector */}
      {advanced && selectedActivity === 'run' && (
        <>
          <Text style={styles.sectionTitle}>Run Type</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeScroll}>
            {RUN_TYPES.map((t) => (
              <Pressable
                key={t.key}
                haptic="select" onPress={() => setSelectedType(t.key)}
                style={[styles.typeCard, selectedType === t.key && styles.typeCardActive]}
              >
                <Ionicons name={t.icon} size={22}
                  color={selectedType === t.key ? colors.brand.blue : colors.text.muted}
                />
                <Text style={[styles.typeLabel, selectedType === t.key && styles.typeLabelActive]}>
                  {t.label}
                </Text>
                <Text style={styles.typeDesc}>{t.desc}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </>
      )}

      <WeekGoalBar goal={weeklyGoal} week={week} />

      {/* This Week Summary */}
      <Text style={styles.sectionTitle}>This Week</Text>
      <View style={styles.weekRow}>
        <WeekStat value={week.km.toFixed(1)} unit="km" label="Distance" />
        <View style={styles.weekDivider} />
        <WeekStat value={week.count.toString()} unit="runs" label="Activities" />
        <View style={styles.weekDivider} />
        <WeekStat value={formatDuration(week.seconds)} unit="" label="Time" />
      </View>

      {advanced && (<>
      {/* Training Calendar (last 4 weeks) */}
      <Text style={styles.sectionTitle}>Training Calendar</Text>
      <TrainingCalendar runs={runs} />

      {/* All-Time Stats */}
      <Text style={styles.sectionTitle}>All Time</Text>
      <View style={styles.statsGrid}>
        <MiniStat label="Distance" value={`${all.km.toFixed(1)} km`} icon="map-outline" color={colors.brand.blue} />
        <MiniStat label="Runs" value={all.count.toString()} icon="footsteps-outline" color={colors.accent.green} />
        <MiniStat label="Time" value={formatDuration(all.seconds)} icon="time-outline" color={colors.status.warning} />
        <MiniStat label="Best Pace" value={bestPace > 0 ? `${formatPace(bestPace)}/km` : '--'} icon="trophy-outline" color="#8B5CF6" />
      </View>

      </>)}

      <RunHistory onOpen={setShowDetail} />
      <ModeSwitch more="Show run types, calendar and all-time stats" less="Show less" />
      <View style={{ height: 70 }} />
    </ScrollView>
  );
}

function WeekGoalBar({ goal, week }: { goal?: RunGoal; week: RunTotals }) {
  if (!goal) return null;
  const progress = goalProgress(goal, week);

  return (
    <Card style={styles.goalCard}>
      <View style={styles.goalHeader}>
        <Ionicons name="flag" size={16} color={colors.brand.blue} />
        <Text style={styles.goalTitle}>Weekly Goal</Text>
        <Text style={styles.goalPct}>{Math.min(100, Math.round(progress * 100))}%</Text>
      </View>
      <View style={styles.goalTrack}>
        <View style={[styles.goalFill, { width: `${Math.min(100, progress * 100)}%` }]} />
      </View>
      <Text style={styles.goalSub}>
        {goalText(goal, week)}
      </Text>
    </Card>
  );
}

function MiniStat({ label, value, icon, color }: {
  label: string; value: string; icon: keyof typeof Ionicons.glyphMap; color: string;
}) {
  return (
    <View style={styles.miniStatCard}>
      <Ionicons name={icon} size={18} color={color} />
      <Text style={styles.miniStatValue}>{value}</Text>
      <Text style={styles.miniStatLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingTop: 20 },
  screenTitle: {
    fontSize: fontSize.xxxl, fontWeight: fontWeight.bold,
    color: colors.text.primary, marginBottom: spacing.lg,
  },
  activityRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  activityBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4,
    paddingVertical: spacing.sm, borderRadius: radius.md,
    backgroundColor: colors.bg.card, borderWidth: 1, borderColor: colors.border.subtle,
  },
  activityBtnActive: { backgroundColor: colors.brand.blue, borderColor: colors.brand.blue },
  activityBtnText: { fontSize: fontSize.xs, color: colors.text.muted, fontWeight: fontWeight.semibold },
  activityBtnTextActive: { color: '#fff' },
  intervalBtn: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.bg.card, marginBottom: spacing.xl },
  startCard: { height: 300, borderRadius: radius.xl, overflow: 'hidden', marginBottom: spacing.xl, justifyContent: 'flex-end', backgroundColor: '#16181D' },
  startShade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 150 },
  startBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, height: 60, margin: spacing.lg,
    borderRadius: radius.full, backgroundColor: colors.brand.blue,
  },
  startTitle: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: '#fff' },
  sectionTitle: {
    fontSize: fontSize.lg, fontWeight: fontWeight.semibold,
    color: colors.text.primary, marginBottom: spacing.md,
  },
  problem: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, marginBottom: spacing.xl,
    backgroundColor: colors.status.warningBg, borderRadius: radius.lg,
  },
  problemTitle: { color: colors.text.primary, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  problemText: { color: colors.text.secondary, fontSize: fontSize.sm, marginTop: 2 },
  problemBtn: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.full, backgroundColor: colors.bg.elevated },
  problemBtnText: { color: colors.text.primary, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  typeScroll: { marginBottom: spacing.xl },
  typeCard: {
    width: 100, backgroundColor: colors.bg.card, borderRadius: radius.lg,
    padding: spacing.md, marginRight: spacing.sm, alignItems: 'center',
    borderWidth: 1, borderColor: colors.border.subtle,
  },
  typeCardActive: { borderColor: colors.brand.blue, backgroundColor: colors.brand.blueBg },
  typeLabel: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: spacing.sm, fontWeight: fontWeight.semibold },
  typeLabelActive: { color: colors.brand.blue },
  typeDesc: { fontSize: 9, color: colors.text.muted, marginTop: 2, textAlign: 'center' },
  weekRow: {
    flexDirection: 'row', backgroundColor: colors.bg.card, borderRadius: radius.lg,
    padding: spacing.xl, marginBottom: spacing.xl,
    borderWidth: 1, borderColor: colors.border.subtle,
  },
  weekDivider: { width: 1, backgroundColor: colors.border.subtle, marginHorizontal: spacing.md },
  goalCard: { marginBottom: spacing.xl },
  goalHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  goalTitle: { flex: 1, fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  goalPct: { fontSize: fontSize.md, fontWeight: fontWeight.bold, color: colors.brand.blue },
  goalTrack: { height: 6, backgroundColor: colors.bg.elevated, borderRadius: 3, overflow: 'hidden', marginBottom: spacing.xs },
  goalFill: { height: '100%', backgroundColor: colors.brand.blue, borderRadius: 3 },
  goalSub: { fontSize: fontSize.xs, color: colors.text.muted },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.xl },
  miniStatCard: {
    width: '48%', flexGrow: 1, backgroundColor: colors.bg.card,
    borderRadius: radius.md, padding: spacing.md,
    borderWidth: 1, borderColor: colors.border.subtle, gap: spacing.xs,
  },
  miniStatValue: { fontSize: fontSize.md, fontWeight: fontWeight.bold, color: colors.text.primary },
  miniStatLabel: { fontSize: fontSize.xs, color: colors.text.muted },
  settingName: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  settingDesc: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
});
