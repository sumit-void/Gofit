import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Modal, Platform, ScrollView, StyleSheet, Switch, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Appear, Card, MapExplorer, ModeSwitch, Pressable, RouteMap, Sheet } from '../../components/ui';
import { ActiveRun } from '../../components/run/ActiveRun';
import { RunOptions } from '../../components/coach/RunOptions';
import { IntervalPicker } from '../../components/run/IntervalPicker';
import { Countdown } from '../../components/run/Countdown';
import { RunSummary } from '../../components/run/RunSummary';
import {
  activityIcon, activityNoun, activityTitle, ACTIVITY_TYPES, effortColor, PR_LABELS, RUN_TYPES,
} from '../../lib/activities';
import { formatDuration, formatPace, parseNum } from '../../lib/calculators';
import { relativeDay, shiftDay, useToday, weekStartKey } from '../../lib/dates';
import { confirm, toast } from '../../lib/feedback';
import { haptics } from '../../lib/haptics';
import { flatten } from '../../lib/intervals';
import { speak } from '../../lib/runCues';
import { locateMe, prepareTracking, startTracking, stopTracking } from '../../lib/runTracking';
import { useStore } from '../../lib/store';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';
import { ActivityType, RoutePoint, RunSession, RunType } from '../../lib/types';

type TabView = 'home' | 'prs' | 'goals' | 'gear' | 'achievements' | 'settings';

const PROBLEMS = {
  denied: ['Location is off for GoFit', 'Allow location so your route, distance and pace can be recorded.'],
  approximate: ['Precise location needed', 'GoFit only has your approximate location. Turn on "Use precise location" to record distance.'],
  'services-off': ['Turn on location', 'GPS is switched off on this phone. Turn it on and try again.'],
} as const;

export default function RunScreen() {
  const insets = useSafeAreaInsets();
  const activeRun = useStore((s) => s.activeRun);
  const runs = useStore((s) => s.runs);
  const startRun = useStore((s) => s.startRun);
  const runSettings = useStore((s) => s.runSettings);
  const updateRunSettings = useStore((s) => s.updateRunSettings);
  const result = useStore((s) => s.lastRunResult);
  const clearRunResult = useStore((s) => s.clearRunResult);

  const [counting, setCounting] = useState(false);
  const [starting, setStarting] = useState(false);
  const [problem, setProblem] = useState<keyof typeof PROBLEMS | null>(null);
  const [selectedType, setSelectedType] = useState<RunType>(runSettings.defaultRunType);
  const [selectedActivity, setSelectedActivity] = useState<ActivityType>(runSettings.defaultActivityType);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [currentTab, setCurrentTab] = useState<TabView>('home');

  const handleStart = useCallback(async () => {
    if (starting) return;
    setStarting(true);
    const found = await prepareTracking(selectedActivity !== 'bike').catch(() => 'services-off' as const);
    setStarting(false);
    setProblem(found);
    if (found) { haptics.error(); return; }
    updateRunSettings({ defaultActivityType: selectedActivity, defaultRunType: selectedType });
    // GPS warms up during the countdown so the first metres aren't lost.
    startTracking().catch(() => {});
    setCounting(true);
  }, [starting, selectedActivity, selectedType, updateRunSettings]);

  const requested = useStore((s) => s.runRequested);
  useEffect(() => {
    if (!requested) return;
    useStore.setState({ runRequested: false });
    if (activeRun) return;
    if (useStore.getState().runPlan) setSelectedActivity('run');
    handleStart();
  }, [requested]);

  const fullscreen = counting || !!activeRun || !!result;
  useEffect(() => useStore.setState({ runFullscreen: fullscreen }), [fullscreen]);

  if (counting) {
    return (
      <Countdown
        seconds={runSettings.countdownSeconds}
        label={`Starting your ${activityNoun(selectedActivity).toLowerCase()}`}
        onCancel={() => { setCounting(false); useStore.setState({ runPlan: null, intervalPlan: null }); stopTracking().catch(() => {}); }}
        onDone={() => {
          haptics.start();
          const { intervalPlan, runPlan } = useStore.getState();
          startRun(intervalPlan ? 'interval' : selectedType, intervalPlan || runPlan ? 'run' : selectedActivity);
          speak(`${activityNoun(selectedActivity)} started`);
          setCounting(false);
        }}
      />
    );
  }

  if (activeRun) return <ActiveRun />;

  const finished = result && runs.find((r) => r.id === result.id);
  if (finished) return <RunSummary run={finished} onClose={clearRunResult} />;

  const detail = runs.find((r) => r.id === detailId);

  return (
    <View style={styles.container}>
      {/* Sub-nav tabs */}
      <View style={[styles.subNav, { paddingTop: insets.top + spacing.sm }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.subNavInner}>
          {([
            { key: 'home' as TabView, label: 'Home', icon: 'home-outline' as const },
            { key: 'prs' as TabView, label: 'PRs', icon: 'trophy-outline' as const },
            { key: 'goals' as TabView, label: 'Goals', icon: 'flag-outline' as const },
            { key: 'gear' as TabView, label: 'Gear', icon: 'footsteps-outline' as const },
            { key: 'achievements' as TabView, label: 'Badges', icon: 'ribbon-outline' as const },
            { key: 'settings' as TabView, label: 'Settings', icon: 'settings-outline' as const },
          ]).map((tab) => (
            <Pressable
              key={tab.key}
              haptic="select" onPress={() => setCurrentTab(tab.key)}
              style={[styles.subNavTab, currentTab === tab.key && styles.subNavTabActive]}
            >
              <Ionicons
                name={tab.icon}
                size={16}
                color={currentTab === tab.key ? colors.brand.blue : colors.text.muted}
              />
              <Text style={[styles.subNavText, currentTab === tab.key && styles.subNavTextActive]}>
                {tab.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {currentTab === 'home' && (
        <RunHomeTab
          selectedType={selectedType} setSelectedType={setSelectedType}
          selectedActivity={selectedActivity} setSelectedActivity={setSelectedActivity}
          handleStartRun={() => { useStore.setState({ runPlan: null, intervalPlan: null }); handleStart(); }} beginIntervals={handleStart} starting={starting} problem={problem} setShowDetail={(r) => setDetailId(r.id)}
        />
      )}
      {currentTab === 'prs' && <PRsTab />}
      {currentTab === 'goals' && <GoalsTab />}
      {currentTab === 'gear' && <GearTab />}
      {currentTab === 'achievements' && <AchievementsTab />}
      {currentTab === 'settings' && <SettingsTab />}

      {detail && (
        <Modal visible animationType="slide" onRequestClose={() => setDetailId(null)} statusBarTranslucent navigationBarTranslucent>
          <RunSummary run={detail} onClose={() => setDetailId(null)} />
        </Modal>
      )}
    </View>
  );
}

// ===== HOME TAB =====
function RunHomeTab({ selectedType, setSelectedType, selectedActivity, setSelectedActivity, handleStartRun, beginIntervals, starting, problem, setShowDetail }: {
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

  const totalDistance = runs.reduce((s, r) => s + r.distance, 0);
  const totalRuns = runs.length;
  const totalDuration = runs.reduce((s, r) => s + (r.activeDuration || r.duration), 0);
  const paces = runs.filter((r) => r.activityType === 'run' && r.distance >= 1 && r.avgPace > 0).map((r) => r.avgPace);
  const bestPace = paces.length ? Math.min(...paces) : 0;

  const monday = weekStartKey(today);
  const thisWeekRuns = runs.filter((r) => r.date >= monday);
  const weekDistance = thisWeekRuns.reduce((s, r) => s + r.distance, 0);
  const weekTime = thisWeekRuns.reduce((s, r) => s + (r.activeDuration || r.duration), 0);

  // Weekly goal progress
  const weeklyGoal = runGoals.find((g) => g.type === 'weekly' && g.isActive);
  let goalProgress = 0;
  if (weeklyGoal) {
    if (weeklyGoal.metric === 'distance') goalProgress = weekDistance / weeklyGoal.target;
    else if (weeklyGoal.metric === 'count') goalProgress = thisWeekRuns.length / weeklyGoal.target;
    else goalProgress = weekTime / weeklyGoal.target;
  }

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

      {/* Weekly Goal Progress */}
      {weeklyGoal && (
        <Card style={styles.goalCard}>
          <View style={styles.goalHeader}>
            <Ionicons name="flag" size={16} color={colors.brand.blue} />
            <Text style={styles.goalTitle}>Weekly Goal</Text>
            <Text style={styles.goalPct}>{Math.min(100, Math.round(goalProgress * 100))}%</Text>
          </View>
          <View style={styles.goalTrack}>
            <View style={[styles.goalFill, { width: `${Math.min(100, goalProgress * 100)}%` }]} />
          </View>
          <Text style={styles.goalSub}>
            {weeklyGoal.metric === 'distance'
              ? `${weekDistance.toFixed(1)} / ${weeklyGoal.target} km`
              : weeklyGoal.metric === 'count'
              ? `${thisWeekRuns.length} / ${weeklyGoal.target} runs`
              : `${formatDuration(weekTime)} / ${formatDuration(weeklyGoal.target)}`}
          </Text>
        </Card>
      )}

      {/* This Week Summary */}
      <Text style={styles.sectionTitle}>This Week</Text>
      <View style={styles.weekRow}>
        <WeekStat value={weekDistance.toFixed(1)} unit="km" label="Distance" />
        <View style={styles.weekDivider} />
        <WeekStat value={thisWeekRuns.length.toString()} unit="runs" label="Activities" />
        <View style={styles.weekDivider} />
        <WeekStat value={formatDuration(weekTime)} unit="" label="Time" />
      </View>

      {advanced && (<>
      {/* Training Calendar (last 4 weeks) */}
      <Text style={styles.sectionTitle}>Training Calendar</Text>
      <TrainingCalendar runs={runs} />

      {/* All-Time Stats */}
      <Text style={styles.sectionTitle}>All Time</Text>
      <View style={styles.statsGrid}>
        <MiniStat label="Distance" value={`${totalDistance.toFixed(1)} km`} icon="map-outline" color={colors.brand.blue} />
        <MiniStat label="Runs" value={totalRuns.toString()} icon="footsteps-outline" color={colors.accent.green} />
        <MiniStat label="Time" value={formatDuration(totalDuration)} icon="time-outline" color={colors.status.warning} />
        <MiniStat label="Best Pace" value={bestPace > 0 ? `${formatPace(bestPace)}/km` : '--'} icon="trophy-outline" color="#8B5CF6" />
      </View>

      </>)}

      {/* Recent Runs */}
      {runs.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Recent Activities</Text>
          {runs.slice(0, 20).map((r, i) => (
            <Appear key={r.id} index={i}><Pressable onPress={() => setShowDetail(r)}>
              <Card style={styles.historyCard}>
                <View style={styles.historyTop}>
                  <View style={styles.historyLeft}>
                    <View style={styles.historyIconWrap}>
                      <Ionicons
                        name={activityIcon(r.activityType)}
                        size={18} color={colors.brand.blue}
                      />
                    </View>
                    <View>
                      <Text style={styles.historyTitle}>
                        {activityTitle(r)}
                      </Text>
                      <Text style={styles.historyDate}>{relativeDay(r.date)}</Text>
                    </View>
                  </View>
                  {r.perceivedEffort && (
                    <View style={styles.effortBadge}>
                      <Ionicons name="heart" size={10} color={effortColor(r.perceivedEffort)} />
                      <Text style={[styles.effortText, { color: effortColor(r.perceivedEffort) }]}>
                        {r.perceivedEffort}
                      </Text>
                    </View>
                  )}
                </View>
                <View style={styles.historyStats}>
                  <HistoryStat label="Distance" value={`${r.distance.toFixed(2)} km`} />
                  <HistoryStat label="Time" value={formatDuration(r.activeDuration || r.duration)} />
                  <HistoryStat label="Pace" value={`${formatPace(r.avgPace)}/km`} />
                  <HistoryStat label="Cal" value={`${r.calories}`} />
                </View>
                {r.route.length > 2 && (
                  <View style={styles.historyMapWrap}>
                    <RouteMap
                      route={r.route}
                      width={width - spacing.lg * 4}
                      height={130} strokeWidth={3}
                    />
                  </View>
                )}
              </Card>
            </Pressable></Appear>
          ))}
        </>
      )}
      <ModeSwitch more="Show run types, calendar and all-time stats" less="Show less" />
      <View style={{ height: 70 }} />
    </ScrollView>
  );
}

// ===== TRAINING CALENDAR =====
function TrainingCalendar({ runs }: { runs: RunSession[] }) {
  const today = useToday();
  const first = shiftDay(weekStartKey(today), -21);
  const byDay = new Map<string, number>();
  runs.forEach((r) => byDay.set(r.date, (byDay.get(r.date) ?? 0) + r.distance));
  const days = Array.from({ length: 28 }, (_, i) => {
    const key = shiftDay(first, i);
    return { key, distance: byDay.get(key) ?? 0 };
  });

  const maxDist = Math.max(...days.map((d) => d.distance), 1);
  const dayNames = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  return (
    <Card style={styles.calendarCard}>
      <View style={styles.calDayLabels}>
        {dayNames.map((d, i) => (
          <Text key={i} style={styles.calDayLabel}>{d}</Text>
        ))}
      </View>
      <View style={styles.calGrid}>
        {days.map((day, i) => {
          const intensity = day.distance / maxDist;
          const isToday = day.key === today;
          return (
            <View
              key={day.key}
              style={[
                styles.calCell,
                day.key > today && { opacity: 0.35 },
                day.distance > 0 && { backgroundColor: `rgba(59,130,246,${0.2 + intensity * 0.8})` },
                isToday && styles.calCellToday,
              ]}
            />
          );
        })}
      </View>
      <View style={styles.calLegend}>
        <Text style={styles.calLegendText}>Less</Text>
        {[0.2, 0.4, 0.6, 0.8, 1].map((o) => (
          <View key={o} style={[styles.calLegendDot, { backgroundColor: `rgba(59,130,246,${o})` }]} />
        ))}
        <Text style={styles.calLegendText}>More</Text>
      </View>
    </Card>
  );
}

// ===== PRs TAB =====
function PRsTab() {
  const runningPRs = useStore((s) => s.runningPRs);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.screenTitle}>Personal Records</Text>
      {runningPRs.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Ionicons name="trophy-outline" size={48} color={colors.text.muted} />
          <Text style={styles.emptyText}>Complete runs to set PRs</Text>
          <Text style={styles.emptySub}>Your fastest 1K, 5K, 10K, half and full marathon are found inside every run</Text>
        </Card>
      ) : (
        runningPRs.map((pr) => (
          <Card key={pr.distance} style={styles.prCard}>
            <View style={styles.prRow}>
              <View style={styles.prLeft}>
                <View style={styles.prIconWrap}>
                  <Ionicons name="trophy" size={20} color={colors.status.warning} />
                </View>
                <View>
                  <Text style={styles.prLabel}>{PR_LABELS[pr.distance] || pr.distance}</Text>
                  <Text style={styles.prDate}>{relativeDay(pr.date)}</Text>
                </View>
              </View>
              <View style={styles.prRight}>
                <Text style={styles.prTime}>{pr.distance === 'longest' ? `${pr.distanceKm.toFixed(2)} km` : formatDuration(pr.time)}</Text>
                <Text style={styles.prPace}>{pr.distance === 'longest' ? formatDuration(pr.time) : `${formatPace(pr.pace)}/km`}</Text>
              </View>
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

// ===== GOALS TAB =====
function GoalsTab() {
  const runs = useStore((s) => s.runs);
  const runGoals = useStore((s) => s.runGoals);
  const addRunGoal = useStore((s) => s.addRunGoal);
  const deleteRunGoal = useStore((s) => s.deleteRunGoal);
  const [showAdd, setShowAdd] = useState(false);
  const [goalType, setGoalType] = useState<'weekly' | 'monthly'>('weekly');
  const [goalMetric, setGoalMetric] = useState<'distance' | 'count' | 'time'>('distance');
  const [goalTarget, setGoalTarget] = useState('');

  const today = useToday();
  const thisWeekRuns = runs.filter((r) => r.date >= weekStartKey(today));
  const thisMonthRuns = runs.filter((r) => r.date.startsWith(today.slice(0, 7)));

  const getProgress = (goal: typeof runGoals[0]) => {
    const relevantRuns = goal.type === 'weekly' ? thisWeekRuns : thisMonthRuns;
    if (goal.metric === 'distance') return relevantRuns.reduce((s, r) => s + r.distance, 0);
    if (goal.metric === 'count') return relevantRuns.length;
    return relevantRuns.reduce((s, r) => s + (r.activeDuration || r.duration), 0);
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <Text style={styles.screenTitle}>Goals</Text>
        <Pressable onPress={() => setShowAdd(true)} style={styles.addBtn}>
          <Ionicons name="add" size={24} color={colors.brand.blue} />
        </Pressable>
      </View>

      {runGoals.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Ionicons name="flag-outline" size={48} color={colors.text.muted} />
          <Text style={styles.emptyText}>Set a training goal</Text>
          <Text style={styles.emptySub}>Track your weekly or monthly distance, time, or run count</Text>
          <Pressable onPress={() => setShowAdd(true)} style={styles.emptyBtn}>
            <Text style={styles.emptyBtnText}>Add Goal</Text>
          </Pressable>
        </Card>
      ) : (
        runGoals.map((goal) => {
          const progress = getProgress(goal);
          const pct = Math.min(1, progress / goal.target);
          return (
            <Card key={goal.id} style={styles.goalItemCard}>
              <View style={styles.goalItemHeader}>
                <View>
                  <Text style={styles.goalItemTitle}>
                    {goal.type === 'weekly' ? 'Weekly' : 'Monthly'} {goal.metric}
                  </Text>
                  <Text style={styles.goalItemSub}>
                    {goal.metric === 'distance' ? `${progress.toFixed(1)} / ${goal.target} km`
                      : goal.metric === 'count' ? `${progress} / ${goal.target} activities`
                      : `${formatDuration(progress)} / ${formatDuration(goal.target)}`}
                  </Text>
                </View>
                <Pressable onPress={() => confirm('Delete goal?', 'Your activities are not affected.', 'Delete', () => deleteRunGoal(goal.id))} haptic="none">
                  <Ionicons name="trash-outline" size={18} color={colors.status.error} />
                </Pressable>
              </View>
              <View style={styles.goalTrack}>
                <LinearGradient
                  colors={pct >= 1 ? [colors.accent.green, colors.accent.greenDark] : [colors.brand.blue, '#1D4ED8']}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                  style={[styles.goalFillGrad, { width: `${pct * 100}%` }]}
                />
              </View>
              <Text style={styles.goalPctText}>
                {pct >= 1 ? 'Goal reached!' : `${Math.round(pct * 100)}% complete`}
              </Text>
            </Card>
          );
        })
      )}

      {/* Add Goal Modal */}
      <Sheet visible={showAdd} onClose={() => setShowAdd(false)} title="New goal">
            <Text style={styles.settingLabel}>Period</Text>
            <View style={styles.chipRow}>
              {(['weekly', 'monthly'] as const).map((t) => (
                <Pressable key={t} onPress={() => setGoalType(t)}
                  style={[styles.chip, goalType === t && styles.chipActive]}>
                  <Text style={[styles.chipText, goalType === t && styles.chipTextActive]}>
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.settingLabel}>Metric</Text>
            <View style={styles.chipRow}>
              {([
                { key: 'distance' as const, label: 'Distance (km)' },
                { key: 'count' as const, label: 'Run Count' },
                { key: 'time' as const, label: 'Time (min)' },
              ]).map((m) => (
                <Pressable key={m.key} onPress={() => setGoalMetric(m.key)}
                  style={[styles.chip, goalMetric === m.key && styles.chipActive]}>
                  <Text style={[styles.chipText, goalMetric === m.key && styles.chipTextActive]}>
                    {m.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.settingLabel}>Target</Text>
            <TextInput
              style={styles.textInput}
              value={goalTarget}
              onChangeText={setGoalTarget}
              keyboardType="numeric"
              placeholder={goalMetric === 'distance' ? '20' : goalMetric === 'count' ? '4' : '120'}
              placeholderTextColor={colors.text.muted}
            />
            <Pressable
              onPress={() => {
                const target = parseNum(goalTarget);
                if (!target) { haptics.error(); toast('Enter a target first'); return; }
                addRunGoal({ type: goalType, metric: goalMetric, target: goalMetric === 'time' ? target * 60 : target, isActive: true });
                setShowAdd(false);
                setGoalTarget('');
              }}
              style={styles.saveGoalBtn}
            >
              <Text style={styles.saveGoalText}>Save Goal</Text>
            </Pressable>
          </Sheet>
    </ScrollView>
  );
}

// ===== GEAR TAB =====
function GearTab() {
  const shoes = useStore((s) => s.shoes);
  const addShoe = useStore((s) => s.addShoe);
  const retireShoe = useStore((s) => s.retireShoe);
  const updateShoe = useStore((s) => s.updateShoe);
  const deleteShoe = useStore((s) => s.deleteShoe);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [maxDist, setMaxDist] = useState('800');
  const [isDefault, setIsDefault] = useState(false);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <Text style={styles.screenTitle}>Gear</Text>
        <Pressable onPress={() => setShowAdd(true)} style={styles.addBtn}>
          <Ionicons name="add" size={24} color={colors.brand.blue} />
        </Pressable>
      </View>

      {shoes.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Ionicons name="footsteps-outline" size={48} color={colors.text.muted} />
          <Text style={styles.emptyText}>Track your shoes</Text>
          <Text style={styles.emptySub}>Add shoes to track distance and know when to replace them</Text>
          <Pressable onPress={() => setShowAdd(true)} style={styles.emptyBtn}>
            <Text style={styles.emptyBtnText}>Add Shoe</Text>
          </Pressable>
        </Card>
      ) : (
        shoes.map((shoe) => {
          const pct = shoe.totalDistance / shoe.maxDistance;
          const isWorn = pct >= 0.8;
          return (
            <Card key={shoe.id} style={{ ...styles.shoeCard, ...(shoe.retiredDate ? { opacity: 0.5 } : {}) }}>
              <View style={styles.shoeHeader}>
                <View style={styles.shoeLeft}>
                  <View style={[styles.shoeIcon, { backgroundColor: isWorn ? colors.status.errorBg : colors.brand.blueBg }]}>
                    <Ionicons name="footsteps" size={20}
                      color={isWorn ? colors.status.error : colors.brand.blue} />
                  </View>
                  <View>
                    <Text style={styles.shoeName}>{shoe.name}</Text>
                    <Text style={styles.shoeBrand}>{shoe.brand}</Text>
                  </View>
                </View>
                {shoe.isDefault && (
                  <View style={styles.defaultBadge}>
                    <Text style={styles.defaultBadgeText}>Default</Text>
                  </View>
                )}
              </View>
              <View style={styles.shoeStats}>
                <Text style={styles.shoeDistance}>{shoe.totalDistance.toFixed(1)} km</Text>
                <Text style={styles.shoeMax}> / {shoe.maxDistance} km</Text>
              </View>
              <View style={styles.goalTrack}>
                <View style={[styles.goalFill, {
                  width: `${Math.min(100, pct * 100)}%`,
                  backgroundColor: pct >= 0.8 ? colors.status.error : colors.brand.blue,
                }]} />
              </View>
              <View style={styles.shoeActions}>
                <Text style={styles.shoeRuns}>{shoe.totalRuns} runs</Text>
                {!shoe.retiredDate && !shoe.isDefault && (
                  <Pressable onPress={() => updateShoe(shoe.id, { isDefault: true })}>
                    <Text style={styles.defaultText}>Set default</Text>
                  </Pressable>
                )}
                {!shoe.retiredDate ? (
                  <Pressable onPress={() => retireShoe(shoe.id)}>
                    <Text style={styles.retireText}>Retire</Text>
                  </Pressable>
                ) : (
                  <Pressable onPress={() => confirm('Delete shoe?', 'Its distance history will be lost.', 'Delete', () => deleteShoe(shoe.id))} haptic="none">
                    <Text style={styles.retireText}>Delete</Text>
                  </Pressable>
                )}
              </View>
            </Card>
          );
        })
      )}

      {/* Add Shoe Modal */}
      <Sheet visible={showAdd} onClose={() => setShowAdd(false)} title="Add shoe">
            
              <Text style={styles.settingLabel}>Shoe Name</Text>
              <TextInput style={styles.textInput} value={name} onChangeText={setName}
                placeholder="Nike Pegasus 40" placeholderTextColor={colors.text.muted} />
              <Text style={styles.settingLabel}>Brand</Text>
              <TextInput style={styles.textInput} value={brand} onChangeText={setBrand}
                placeholder="Nike" placeholderTextColor={colors.text.muted} />
              <Text style={styles.settingLabel}>Max Distance (km)</Text>
              <TextInput style={styles.textInput} value={maxDist} onChangeText={setMaxDist}
                keyboardType="numeric" placeholderTextColor={colors.text.muted} />
              <View style={styles.switchRow}>
                <Text style={styles.settingLabel}>Set as Default</Text>
                <Switch value={isDefault} onValueChange={setIsDefault}
                  trackColor={{ false: colors.bg.elevated, true: colors.brand.blue }}
                  thumbColor="#fff" />
              </View>
              <Pressable
                onPress={() => {
                  if (!name.trim()) { haptics.error(); toast('Give your shoe a name'); return; }
                  addShoe({ name: name.trim(), brand: brand.trim(), maxDistance: parseNum(maxDist) || 800, isDefault });
                  setShowAdd(false);
                  setName(''); setBrand(''); setMaxDist('800'); setIsDefault(false);
                }}
                style={styles.saveGoalBtn}
              >
                <Text style={styles.saveGoalText}>Add Shoe</Text>
              </Pressable>
            
          </Sheet>
    </ScrollView>
  );
}

// ===== ACHIEVEMENTS TAB =====
function AchievementsTab() {
  const achievements = useStore((s) => s.runAchievements);
  const unlocked = achievements.filter((a) => a.unlockedAt);
  const locked = achievements.filter((a) => !a.unlockedAt);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.screenTitle}>Achievements</Text>
      <Text style={styles.achieveCount}>{unlocked.length} / {achievements.length} unlocked</Text>

      {unlocked.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Unlocked</Text>
          <View style={styles.achieveGrid}>
            {unlocked.map((a) => (
              <View key={a.id} style={styles.achieveCard}>
                <LinearGradient
                  colors={[colors.status.warning, '#D97706']}
                  style={styles.achieveIconWrap}
                >
                  <Ionicons name={a.icon as keyof typeof Ionicons.glyphMap} size={24} color="#fff" />
                </LinearGradient>
                <Text style={styles.achieveTitle}>{a.title}</Text>
                <Text style={styles.achieveDesc}>{a.description}</Text>
              </View>
            ))}
          </View>
        </>
      )}

      {locked.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Locked</Text>
          <View style={styles.achieveGrid}>
            {locked.map((a) => {
              const pct = a.target > 0 ? Math.min(1, a.progress / a.target) : 0;
              return (
                <View key={a.id} style={[styles.achieveCard, styles.achieveCardLocked]}>
                  <View style={styles.achieveIconLocked}>
                    <Ionicons name={a.icon as keyof typeof Ionicons.glyphMap} size={24} color={colors.text.muted} />
                  </View>
                  <Text style={[styles.achieveTitle, { color: colors.text.muted }]}>{a.title}</Text>
                  <Text style={styles.achieveDesc}>{a.description}</Text>
                  <View style={styles.achieveProgress}>
                    <View style={[styles.achieveProgressFill, { width: `${pct * 100}%` }]} />
                  </View>
                  <Text style={styles.achievePct}>{Math.round(pct * 100)}%</Text>
                </View>
              );
            })}
          </View>
        </>
      )}
    </ScrollView>
  );
}

// ===== SETTINGS TAB =====
function SettingsTab() {
  const settings = useStore((s) => s.runSettings);
  const update = useStore((s) => s.updateRunSettings);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.screenTitle}>Run Settings</Text>
      <SettingSwitch
        title="Vibration" desc="Buzz on start, every km, pause and taps" value={settings.haptics}
        onChange={(v) => { update({ haptics: v }); if (v) haptics.split(); }}
      />
      <SettingSwitch
        title="Voice updates" desc="Speak your time and pace every km" value={settings.audioCues}
        onChange={(v) => { update({ audioCues: v }); if (v) speak('Voice updates on'); }}
      />
      <SettingSwitch
        title="Auto-pause" desc="Stop the clock when you stop moving" value={settings.autoPause}
        onChange={(v) => update({ autoPause: v })}
      />
      <SettingSwitch
        title="Vehicle check" desc="Pause when you seem to be on a train, bus or scooter. Uses your footsteps and speed." value={settings.rideCheck}
        onChange={(v) => update({ rideCheck: v })}
      />
      <SettingSwitch
        title="Advanced mode" desc="Show every stat and option across the app" value={settings.advanced}
        onChange={(v) => update({ advanced: v })}
      />
      <SettingSwitch
        title="Street maps" desc="Loads map images from OpenStreetMap, which sees the area shown. Off draws your route only."
        value={settings.mapTiles} onChange={(v) => update({ mapTiles: v })}
      />
      <Card style={styles.settingCard}>
        <Text style={styles.settingName}>Countdown</Text>
        <View style={[styles.chipRow, { marginTop: spacing.sm }]}>
          {[3, 5, 10].map((s) => (
            <Pressable key={s} haptic="select" onPress={() => update({ countdownSeconds: s })}
              style={[styles.chip, settings.countdownSeconds === s && styles.chipActive]}>
              <Text style={[styles.chipText, settings.countdownSeconds === s && styles.chipTextActive]}>{s}s</Text>
            </Pressable>
          ))}
        </View>
      </Card>
    </ScrollView>
  );
}

function SettingSwitch({ title, desc, value, onChange }: {
  title: string; desc: string; value: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <Card style={styles.settingCard}>
      <View style={styles.switchRow}>
        <View style={{ flex: 1, marginRight: spacing.md }}>
          <Text style={styles.settingName}>{title}</Text>
          <Text style={styles.settingDesc}>{desc}</Text>
        </View>
        <Switch
          value={value} onValueChange={(v) => { haptics.select(); onChange(v); }} accessibilityLabel={title}
          trackColor={{ false: colors.bg.elevated, true: colors.brand.blue }} thumbColor="#fff"
        />
      </View>
    </Card>
  );
}

// ===== HELPER COMPONENTS =====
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

function WeekStat({ value, unit, label }: { value: string; unit: string; label: string }) {
  return (
    <View style={styles.weekStat}>
      <Text style={styles.weekValue}>{value}</Text>
      <Text style={styles.weekUnit}>{unit}</Text>
      <Text style={styles.weekLabel}>{label}</Text>
    </View>
  );
}

function HistoryStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.historyStat}>
      <Text style={styles.historyStatValue}>{value}</Text>
      <Text style={styles.historyStatLabel}>{label}</Text>
    </View>
  );
}

// ===== STYLES =====
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.primary },
  content: { padding: spacing.lg, paddingTop: 20 },
  screenTitle: {
    fontSize: fontSize.xxxl, fontWeight: fontWeight.bold,
    color: colors.text.primary, marginBottom: spacing.lg,
  },

  // Sub-nav
  subNav: { backgroundColor: colors.bg.secondary, borderBottomWidth: 1, borderBottomColor: colors.border.subtle, zIndex: 10 },
  subNavInner: { paddingHorizontal: spacing.md, gap: spacing.xs },
  subNavTab: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    borderBottomWidth: 2, borderBottomColor: 'transparent',
  },
  subNavTabActive: { borderBottomColor: colors.brand.blue },
  subNavText: { fontSize: fontSize.xs, color: colors.text.muted, fontWeight: fontWeight.medium },
  subNavTextActive: { color: colors.brand.blue },

  // Activity type
  activityRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  activityBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4,
    paddingVertical: spacing.sm, borderRadius: radius.md,
    backgroundColor: colors.bg.card, borderWidth: 1, borderColor: colors.border.subtle,
  },
  activityBtnActive: { backgroundColor: colors.brand.blue, borderColor: colors.brand.blue },
  activityBtnText: { fontSize: fontSize.xs, color: colors.text.muted, fontWeight: fontWeight.semibold },
  activityBtnTextActive: { color: '#fff' },

  // Start Card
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
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  addBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.brand.blueBg, alignItems: 'center', justifyContent: 'center',
  },

  problem: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, marginBottom: spacing.xl,
    backgroundColor: colors.status.warningBg, borderRadius: radius.lg,
  },
  problemTitle: { color: colors.text.primary, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  problemText: { color: colors.text.secondary, fontSize: fontSize.sm, marginTop: 2 },
  problemBtn: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.full, backgroundColor: colors.bg.elevated },
  problemBtnText: { color: colors.text.primary, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },

  // Run Type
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

  // Week
  weekRow: {
    flexDirection: 'row', backgroundColor: colors.bg.card, borderRadius: radius.lg,
    padding: spacing.xl, marginBottom: spacing.xl,
    borderWidth: 1, borderColor: colors.border.subtle,
  },
  weekStat: { flex: 1, alignItems: 'center' },
  weekDivider: { width: 1, backgroundColor: colors.border.subtle, marginHorizontal: spacing.md },
  weekValue: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, color: colors.text.primary },
  weekUnit: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  weekLabel: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: spacing.xs },

  // Goal
  goalCard: { marginBottom: spacing.xl },
  goalHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  goalTitle: { flex: 1, fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  goalPct: { fontSize: fontSize.md, fontWeight: fontWeight.bold, color: colors.brand.blue },
  goalTrack: { height: 6, backgroundColor: colors.bg.elevated, borderRadius: 3, overflow: 'hidden', marginBottom: spacing.xs },
  goalFill: { height: '100%', backgroundColor: colors.brand.blue, borderRadius: 3 },
  goalFillGrad: { height: '100%', borderRadius: 3 },
  goalSub: { fontSize: fontSize.xs, color: colors.text.muted },
  goalItemCard: { marginBottom: spacing.md },
  goalItemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.sm },
  goalItemTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary, textTransform: 'capitalize' },
  goalItemSub: { fontSize: fontSize.sm, color: colors.text.muted, marginTop: 2 },
  goalPctText: { fontSize: fontSize.xs, color: colors.brand.blue, marginTop: spacing.xs },

  // Calendar
  calendarCard: { marginBottom: spacing.xl, padding: spacing.md },
  calDayLabels: { flexDirection: 'row', marginBottom: spacing.xs },
  calDayLabel: { flex: 1, textAlign: 'center', fontSize: 9, color: colors.text.muted },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calCell: {
    width: `${100 / 7 - 1}%`, height: 20,
    backgroundColor: colors.bg.elevated, borderRadius: 3, margin: '0.5%',
  },
  calCellToday: { borderWidth: 1, borderColor: colors.brand.blue },
  calLegend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: spacing.sm, gap: 3 },
  calLegendText: { fontSize: 8, color: colors.text.muted },
  calLegendDot: { width: 10, height: 10, borderRadius: 2 },

  // Stats Grid
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.xl },
  miniStatCard: {
    width: '48%', flexGrow: 1, backgroundColor: colors.bg.card,
    borderRadius: radius.md, padding: spacing.md,
    borderWidth: 1, borderColor: colors.border.subtle, gap: spacing.xs,
  },
  miniStatValue: { fontSize: fontSize.md, fontWeight: fontWeight.bold, color: colors.text.primary },
  miniStatLabel: { fontSize: fontSize.xs, color: colors.text.muted },

  // History
  historyCard: { marginBottom: spacing.md },
  historyTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  historyLeft: { flexDirection: 'row', alignItems: 'center' },
  historyIconWrap: {
    width: 36, height: 36, borderRadius: radius.sm,
    backgroundColor: colors.brand.blueBg, alignItems: 'center', justifyContent: 'center',
    marginRight: spacing.md,
  },
  historyTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  historyDate: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  historyStats: { flexDirection: 'row', justifyContent: 'space-between' },
  historyStat: { alignItems: 'center' },
  historyStatValue: { fontSize: fontSize.sm, fontWeight: fontWeight.bold, color: colors.text.primary },
  historyStatLabel: { fontSize: 10, color: colors.text.muted, marginTop: 2 },
  historyMapWrap: {
    marginTop: spacing.md, backgroundColor: colors.bg.elevated,
    borderRadius: radius.sm, overflow: 'hidden',
  },
  effortBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: colors.bg.elevated, paddingHorizontal: spacing.sm,
    paddingVertical: 2, borderRadius: radius.full,
  },
  effortText: { fontSize: fontSize.xs, fontWeight: fontWeight.bold },

  // PRs
  prCard: { marginBottom: spacing.sm },
  prRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  prLeft: { flexDirection: 'row', alignItems: 'center' },
  prIconWrap: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.status.warningBg, alignItems: 'center', justifyContent: 'center',
    marginRight: spacing.md,
  },
  prLabel: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  prDate: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  prRight: { alignItems: 'flex-end' },
  prTime: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.accent.green },
  prPace: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },

  // Shoes
  shoeCard: { marginBottom: spacing.md },
  shoeHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  shoeLeft: { flexDirection: 'row', alignItems: 'center' },
  shoeIcon: {
    width: 40, height: 40, borderRadius: radius.sm,
    alignItems: 'center', justifyContent: 'center', marginRight: spacing.md,
  },
  shoeName: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  shoeBrand: { fontSize: fontSize.xs, color: colors.text.muted },
  defaultBadge: { backgroundColor: colors.brand.blueBg, paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.full },
  defaultBadgeText: { fontSize: fontSize.xs, color: colors.brand.blue, fontWeight: fontWeight.semibold },
  shoeStats: { flexDirection: 'row', alignItems: 'baseline', marginBottom: spacing.xs },
  shoeDistance: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.text.primary },
  shoeMax: { fontSize: fontSize.sm, color: colors.text.muted },
  shoeActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
  shoeRuns: { fontSize: fontSize.xs, color: colors.text.muted },
  defaultText: { fontSize: fontSize.xs, color: colors.brand.blueLight },
  retireText: { fontSize: fontSize.xs, color: colors.status.error },

  // Achievements
  achieveCount: { fontSize: fontSize.sm, color: colors.text.muted, marginBottom: spacing.lg, marginTop: -spacing.sm },
  achieveGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginBottom: spacing.xl },
  achieveCard: {
    width: '47%', backgroundColor: colors.bg.card, borderRadius: radius.lg,
    padding: spacing.lg, alignItems: 'center', borderWidth: 1, borderColor: colors.border.subtle,
  },
  achieveCardLocked: { opacity: 0.6 },
  achieveIconWrap: {
    width: 48, height: 48, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm,
  },
  achieveIconLocked: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: colors.bg.elevated, alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  achieveTitle: { fontSize: fontSize.sm, fontWeight: fontWeight.bold, color: colors.text.primary, textAlign: 'center' },
  achieveDesc: { fontSize: 10, color: colors.text.muted, textAlign: 'center', marginTop: 2 },
  achieveProgress: { height: 3, width: '100%', backgroundColor: colors.bg.elevated, borderRadius: 2, marginTop: spacing.sm, overflow: 'hidden' },
  achieveProgressFill: { height: '100%', backgroundColor: colors.brand.blue, borderRadius: 2 },
  achievePct: { fontSize: 9, color: colors.text.muted, marginTop: 2 },

  // Settings
  settingCard: { marginBottom: spacing.md },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  settingName: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  settingDesc: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  settingLabel: { fontSize: fontSize.sm, color: colors.text.muted, marginBottom: spacing.xs, marginTop: spacing.sm },
  textInput: {
    backgroundColor: colors.bg.card, borderRadius: radius.md,
    paddingVertical: spacing.md, paddingHorizontal: spacing.lg,
    fontSize: fontSize.md, color: colors.text.primary,
    borderWidth: 1, borderColor: colors.border.subtle,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    backgroundColor: colors.bg.card, borderRadius: radius.full,
    borderWidth: 1, borderColor: colors.border.subtle,
  },
  chipActive: { backgroundColor: colors.brand.blueBg, borderColor: colors.brand.blue },
  chipText: { fontSize: fontSize.sm, color: colors.text.muted },
  chipTextActive: { color: colors.brand.blue },
  saveGoalBtn: {
    backgroundColor: colors.brand.blue, borderRadius: radius.md,
    paddingVertical: spacing.lg, alignItems: 'center', marginTop: spacing.lg,
  },
  saveGoalText: { color: '#fff', fontWeight: fontWeight.bold, fontSize: fontSize.md },

  // Empty states
  emptyCard: { alignItems: 'center', paddingVertical: spacing.xxl },
  emptyText: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, color: colors.text.primary, marginTop: spacing.md },
  emptySub: { fontSize: fontSize.sm, color: colors.text.muted, marginTop: spacing.xs, textAlign: 'center', paddingHorizontal: spacing.lg },
  emptyBtn: {
    marginTop: spacing.lg, backgroundColor: colors.brand.blueBg,
    paddingHorizontal: spacing.xl, paddingVertical: spacing.sm, borderRadius: radius.md,
  },
  emptyBtnText: { color: colors.brand.blue, fontWeight: fontWeight.semibold, fontSize: fontSize.sm },






});
