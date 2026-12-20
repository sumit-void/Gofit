import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, Pressable, Modal, Dimensions,
  Platform, TextInput, Switch,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../lib/store';
import { Card, StatCard, RouteMap, ElevationChart, PaceChart } from '../../components/ui';
import { formatDuration, formatPace } from '../../lib/calculators';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';
import { RunSession, RunType, ActivityType, Shoe, RunningPR } from '../../lib/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const MAP_HEIGHT = 200;

const ACTIVITY_TYPES: { key: ActivityType; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'run', label: 'Run', icon: 'footsteps' },
  { key: 'walk', label: 'Walk', icon: 'walk' },
  { key: 'hike', label: 'Hike', icon: 'trail-sign' },
  { key: 'bike', label: 'Bike', icon: 'bicycle' },
];

const RUN_TYPES: { key: RunType; label: string; icon: keyof typeof Ionicons.glyphMap; desc: string }[] = [
  { key: 'easy', label: 'Easy Run', icon: 'walk-outline', desc: 'Relaxed pace' },
  { key: 'tempo', label: 'Tempo', icon: 'speedometer-outline', desc: 'Sustained effort' },
  { key: 'interval', label: 'Intervals', icon: 'pulse-outline', desc: 'High intensity bursts' },
  { key: 'long', label: 'Long Run', icon: 'trail-sign-outline', desc: 'Distance focused' },
  { key: 'race', label: 'Race', icon: 'trophy-outline', desc: 'Competition pace' },
  { key: 'fartlek', label: 'Fartlek', icon: 'shuffle-outline', desc: 'Speed play' },
];

const PR_LABELS: Record<string, string> = {
  '1km': '1 KM', '5km': '5 KM', '10km': '10 KM',
  'half': 'Half Marathon', 'marathon': 'Marathon', 'longest': 'Longest',
};

type TabView = 'home' | 'prs' | 'goals' | 'gear' | 'achievements' | 'settings';

export default function RunScreen() {
  const activeRun = useStore((s) => s.activeRun);
  const runs = useStore((s) => s.runs);
  const startRun = useStore((s) => s.startRun);
  const runSettings = useStore((s) => s.runSettings);
  const shoes = useStore((s) => s.shoes);

  const [countdown, setCountdown] = useState<number | null>(null);
  const [selectedType, setSelectedType] = useState<RunType>(runSettings.defaultRunType);
  const [selectedActivity, setSelectedActivity] = useState<ActivityType>(runSettings.defaultActivityType);
  const [showDetail, setShowDetail] = useState<RunSession | null>(null);
  const [showSummary, setShowSummary] = useState<RunSession | null>(null);
  const [currentTab, setCurrentTab] = useState<TabView>('home');
  const prevRunsRef = useRef(runs.length);

  useEffect(() => {
    if (runs.length > prevRunsRef.current) {
      setShowSummary(runs[0]);
    }
    prevRunsRef.current = runs.length;
  }, [runs.length]);

  const handleStartRun = useCallback(() => {
    setCountdown(runSettings.countdownSeconds);
  }, [runSettings.countdownSeconds]);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) {
      setCountdown(null);
      const defaultShoe = shoes.find((s) => s.isDefault && !s.retiredDate);
      startRun(selectedType, selectedActivity, defaultShoe?.id);
      return;
    }
    const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown, selectedType, selectedActivity, startRun, shoes]);

  if (countdown !== null) {
    return <CountdownOverlay count={countdown} activity={selectedActivity} />;
  }

  if (activeRun) {
    return <ActiveRunView />;
  }

  if (showSummary) {
    return <RunSummaryView run={showSummary} onClose={() => setShowSummary(null)} />;
  }

  return (
    <View style={styles.container}>
      {/* Sub-nav tabs */}
      <View style={styles.subNav}>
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
              onPress={() => setCurrentTab(tab.key)}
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
          handleStartRun={handleStartRun} setShowDetail={setShowDetail}
        />
      )}
      {currentTab === 'prs' && <PRsTab />}
      {currentTab === 'goals' && <GoalsTab />}
      {currentTab === 'gear' && <GearTab />}
      {currentTab === 'achievements' && <AchievementsTab />}
      {currentTab === 'settings' && <SettingsTab />}

      {showDetail && <RunDetailModal run={showDetail} onClose={() => setShowDetail(null)} />}
    </View>
  );
}

// ===== HOME TAB =====
function RunHomeTab({ selectedType, setSelectedType, selectedActivity, setSelectedActivity, handleStartRun, setShowDetail }: {
  selectedType: RunType; setSelectedType: (t: RunType) => void;
  selectedActivity: ActivityType; setSelectedActivity: (a: ActivityType) => void;
  handleStartRun: () => void; setShowDetail: (r: RunSession) => void;
}) {
  const runs = useStore((s) => s.runs);
  const runGoals = useStore((s) => s.runGoals);

  const totalDistance = runs.reduce((s, r) => s + r.distance, 0);
  const totalRuns = runs.length;
  const totalDuration = runs.reduce((s, r) => s + (r.activeDuration || r.duration), 0);
  const bestPace = runs.length > 0
    ? Math.min(...runs.filter((r) => r.avgPace > 0).map((r) => r.avgPace))
    : 0;

  const thisWeekRuns = runs.filter((r) => {
    const d = new Date(r.date);
    return d >= new Date(Date.now() - 7 * 86400000);
  });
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
            onPress={() => setSelectedActivity(a.key)}
            style={[styles.activityBtn, selectedActivity === a.key && styles.activityBtnActive]}
          >
            <Ionicons name={a.icon} size={18} color={selectedActivity === a.key ? '#fff' : colors.text.muted} />
            <Text style={[styles.activityBtnText, selectedActivity === a.key && styles.activityBtnTextActive]}>
              {a.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Start Button */}
      <Pressable onPress={handleStartRun} style={({ pressed }) => [pressed && { opacity: 0.9 }]}>
        <LinearGradient
          colors={[colors.brand.blue, '#1D4ED8']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={styles.startCard}
        >
          <View style={styles.startInner}>
            <View style={styles.startIconWrap}>
              <Ionicons name="play" size={32} color="#fff" />
            </View>
            <View style={styles.startTextWrap}>
              <Text style={styles.startTitle}>
                Start {ACTIVITY_TYPES.find((a) => a.key === selectedActivity)?.label}
              </Text>
              <Text style={styles.startSub}>GPS tracking with live stats</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={24} color="rgba(255,255,255,0.6)" />
        </LinearGradient>
      </Pressable>

      {/* Run Type Selector */}
      {selectedActivity === 'run' && (
        <>
          <Text style={styles.sectionTitle}>Run Type</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeScroll}>
            {RUN_TYPES.map((t) => (
              <Pressable
                key={t.key}
                onPress={() => setSelectedType(t.key)}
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

      {/* Recent Runs */}
      {runs.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Recent Activities</Text>
          {runs.slice(0, 15).map((r) => (
            <Pressable key={r.id} onPress={() => setShowDetail(r)}>
              <Card style={styles.historyCard}>
                <View style={styles.historyTop}>
                  <View style={styles.historyLeft}>
                    <View style={styles.historyIconWrap}>
                      <Ionicons
                        name={getActivityIcon(r.activityType)}
                        size={18} color={colors.brand.blue}
                      />
                    </View>
                    <View>
                      <Text style={styles.historyTitle}>
                        {getRunTypeLabel(r.runType)} {getActivityLabel(r.activityType)}
                      </Text>
                      <Text style={styles.historyDate}>{formatRunDate(r.date)}</Text>
                    </View>
                  </View>
                  {r.perceivedEffort && (
                    <View style={styles.effortBadge}>
                      <Ionicons name="heart" size={10} color={getEffortColor(r.perceivedEffort)} />
                      <Text style={[styles.effortText, { color: getEffortColor(r.perceivedEffort) }]}>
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
                      width={SCREEN_WIDTH - spacing.lg * 4}
                      height={80}
                      strokeColor={colors.brand.blue}
                      strokeWidth={2}
                      showDots padding={10}
                    />
                  </View>
                )}
              </Card>
            </Pressable>
          ))}
        </>
      )}
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

// ===== TRAINING CALENDAR =====
function TrainingCalendar({ runs }: { runs: RunSession[] }) {
  const weeks = 4;
  const today = new Date();
  const days: { date: Date; distance: number }[] = [];

  for (let i = weeks * 7 - 1; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000);
    const dateStr = d.toISOString().split('T')[0];
    const dayRuns = runs.filter((r) => r.date === dateStr);
    const dist = dayRuns.reduce((s, r) => s + r.distance, 0);
    days.push({ date: d, distance: dist });
  }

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
          const isToday = day.date.toDateString() === today.toDateString();
          return (
            <View
              key={i}
              style={[
                styles.calCell,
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
          <Text style={styles.emptySub}>PRs are tracked at 1K, 5K, 10K, Half & Full Marathon</Text>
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
                  <Text style={styles.prDate}>{pr.date}</Text>
                </View>
              </View>
              <View style={styles.prRight}>
                <Text style={styles.prTime}>{formatDuration(pr.time)}</Text>
                <Text style={styles.prPace}>{formatPace(pr.pace)}/km</Text>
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

  const thisWeekRuns = runs.filter((r) => new Date(r.date) >= new Date(Date.now() - 7 * 86400000));
  const thisMonthRuns = runs.filter((r) => {
    const d = new Date(r.date);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });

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
                <Pressable onPress={() => deleteRunGoal(goal.id)}>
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
      <Modal visible={showAdd} transparent animationType="slide" onRequestClose={() => setShowAdd(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setShowAdd(false)}>
          <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Goal</Text>
              <Pressable onPress={() => setShowAdd(false)}>
                <Ionicons name="close" size={24} color={colors.text.primary} />
              </Pressable>
            </View>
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
                const target = parseFloat(goalTarget);
                if (!target) return;
                addRunGoal({ type: goalType, metric: goalMetric, target: goalMetric === 'time' ? target * 60 : target, isActive: true });
                setShowAdd(false);
                setGoalTarget('');
              }}
              style={styles.saveGoalBtn}
            >
              <Text style={styles.saveGoalText}>Save Goal</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

// ===== GEAR TAB =====
function GearTab() {
  const shoes = useStore((s) => s.shoes);
  const addShoe = useStore((s) => s.addShoe);
  const retireShoe = useStore((s) => s.retireShoe);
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
                {!shoe.retiredDate ? (
                  <Pressable onPress={() => retireShoe(shoe.id)}>
                    <Text style={styles.retireText}>Retire</Text>
                  </Pressable>
                ) : (
                  <Pressable onPress={() => deleteShoe(shoe.id)}>
                    <Text style={styles.retireText}>Delete</Text>
                  </Pressable>
                )}
              </View>
            </Card>
          );
        })
      )}

      {/* Add Shoe Modal */}
      <Modal visible={showAdd} transparent animationType="slide" onRequestClose={() => setShowAdd(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setShowAdd(false)}>
          <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Shoe</Text>
              <Pressable onPress={() => setShowAdd(false)}>
                <Ionicons name="close" size={24} color={colors.text.primary} />
              </Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled">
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
                  if (!name.trim()) return;
                  addShoe({ name, brand, maxDistance: parseInt(maxDist) || 800, isDefault });
                  setShowAdd(false);
                  setName(''); setBrand(''); setMaxDist('800'); setIsDefault(false);
                }}
                style={styles.saveGoalBtn}
              >
                <Text style={styles.saveGoalText}>Add Shoe</Text>
              </Pressable>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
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

      <Card style={styles.settingCard}>
        <View style={styles.switchRow}>
          <View>
            <Text style={styles.settingName}>Auto-Pause</Text>
            <Text style={styles.settingDesc}>Pause when you stop moving</Text>
          </View>
          <Switch value={settings.autoPause} onValueChange={(v) => update({ autoPause: v })}
            trackColor={{ false: colors.bg.elevated, true: colors.brand.blue }} thumbColor="#fff" />
        </View>
      </Card>

      <Card style={styles.settingCard}>
        <View style={styles.switchRow}>
          <View>
            <Text style={styles.settingName}>Audio Cues</Text>
            <Text style={styles.settingDesc}>Voice feedback every km</Text>
          </View>
          <Switch value={settings.audioCues} onValueChange={(v) => update({ audioCues: v })}
            trackColor={{ false: colors.bg.elevated, true: colors.brand.blue }} thumbColor="#fff" />
        </View>
      </Card>

      <Card style={styles.settingCard}>
        <View style={styles.switchRow}>
          <View>
            <Text style={styles.settingName}>Haptic Feedback</Text>
            <Text style={styles.settingDesc}>Vibrate on km splits</Text>
          </View>
          <Switch value={settings.hapticFeedback} onValueChange={(v) => update({ hapticFeedback: v })}
            trackColor={{ false: colors.bg.elevated, true: colors.brand.blue }} thumbColor="#fff" />
        </View>
      </Card>

      <Card style={styles.settingCard}>
        <Text style={styles.settingName}>Countdown</Text>
        <View style={styles.chipRow}>
          {[3, 5, 10].map((s) => (
            <Pressable key={s}
              onPress={() => update({ countdownSeconds: s })}
              style={[styles.chip, settings.countdownSeconds === s && styles.chipActive]}>
              <Text style={[styles.chipText, settings.countdownSeconds === s && styles.chipTextActive]}>{s}s</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <Card style={styles.settingCard}>
        <Text style={styles.settingName}>Auto-Pause Speed</Text>
        <Text style={styles.settingDesc}>Pause below this speed (km/h)</Text>
        <View style={styles.chipRow}>
          {[0.5, 1.0, 1.5, 2.0].map((s) => (
            <Pressable key={s}
              onPress={() => update({ autoPauseSpeed: s })}
              style={[styles.chip, settings.autoPauseSpeed === s && styles.chipActive]}>
              <Text style={[styles.chipText, settings.autoPauseSpeed === s && styles.chipTextActive]}>{s}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <Card style={styles.settingCard}>
        <View style={styles.switchRow}>
          <View>
            <Text style={styles.settingName}>Show Cadence</Text>
            <Text style={styles.settingDesc}>Display steps per minute</Text>
          </View>
          <Switch value={settings.showCadence} onValueChange={(v) => update({ showCadence: v })}
            trackColor={{ false: colors.bg.elevated, true: colors.brand.blue }} thumbColor="#fff" />
        </View>
      </Card>
    </ScrollView>
  );
}

// ===== COUNTDOWN =====
function CountdownOverlay({ count, activity }: { count: number; activity: ActivityType }) {
  return (
    <View style={styles.countdownContainer}>
      <LinearGradient colors={[colors.brand.blue + '40', colors.bg.primary]} style={styles.countdownGrad}>
        <Text style={styles.countdownLabel}>GET READY</Text>
        <Text style={styles.countdownNum}>{count === 0 ? 'GO!' : count}</Text>
        <Text style={styles.countdownSub}>
          {count > 0 ? `Starting ${getActivityLabel(activity)}...` : "Let's go!"}
        </Text>
      </LinearGradient>
    </View>
  );
}

// ===== ACTIVE RUN VIEW =====
function ActiveRunView() {
  const activeRun = useStore((s) => s.activeRun)!;
  const updateRunPosition = useStore((s) => s.updateRunPosition);
  const pauseRun = useStore((s) => s.pauseRun);
  const resumeRun = useStore((s) => s.resumeRun);
  const completeRun = useStore((s) => s.completeRun);
  const settings = useStore((s) => s.runSettings);
  const prevSplitCount = useRef(activeRun.splits.length);

  const [elapsed, setElapsed] = useState(0);
  const [showStopConfirm, setShowStopConfirm] = useState(false);
  const [showEffortRating, setShowEffortRating] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      const totalElapsed = (Date.now() - new Date(activeRun.startTime).getTime()) / 1000;
      let pausedTime = activeRun.pausedTime;
      if (activeRun.status === 'paused' && activeRun.lastPausedAt) {
        pausedTime += (Date.now() - activeRun.lastPausedAt) / 1000;
      }
      setElapsed(Math.floor(totalElapsed - pausedTime));
    }, 1000);
    return () => clearInterval(timer);
  }, [activeRun.startTime, activeRun.pausedTime, activeRun.status, activeRun.lastPausedAt]);

  // Audio cue on new split
  useEffect(() => {
    if (activeRun.splits.length > prevSplitCount.current && settings.audioCues) {
      const lastSplit = activeRun.splits[activeRun.splits.length - 1];
      speakCue(`Kilometer ${lastSplit.km}. Pace ${formatPace(lastSplit.pace)} per kilometer.`);
    }
    prevSplitCount.current = activeRun.splits.length;
  }, [activeRun.splits.length, settings.audioCues]);

  useEffect(() => {
    if (activeRun.status !== 'active') return;
    let watchId: any;
    const startTracking = async () => {
      if (Platform.OS === 'web') {
        if ('geolocation' in navigator) {
          watchId = navigator.geolocation.watchPosition(
            (pos) => updateRunPosition(pos.coords.latitude, pos.coords.longitude, pos.coords.altitude ?? undefined, pos.coords.speed ?? undefined),
            () => {},
            { enableHighAccuracy: true }
          );
        }
      } else {
        try {
          const Location = require('expo-location');
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status !== 'granted') return;
          watchId = await Location.watchPositionAsync(
            { accuracy: Location.Accuracy.BestForNavigation, distanceInterval: 5, timeInterval: 3000 },
            (loc: any) => updateRunPosition(loc.coords.latitude, loc.coords.longitude, loc.coords.altitude ?? undefined, loc.coords.speed ?? undefined)
          );
        } catch {}
      }
    };
    startTracking();
    return () => {
      if (watchId) {
        if (Platform.OS === 'web' && 'geolocation' in navigator) navigator.geolocation.clearWatch(watchId);
        else if (watchId?.remove) watchId.remove();
      }
    };
  }, [activeRun.status, updateRunPosition]);

  const handleStop = () => {
    if (activeRun.distance < 0.01 && elapsed < 10) {
      completeRun(); return;
    }
    setShowStopConfirm(true);
  };

  const handleFinish = () => {
    setShowStopConfirm(false);
    setShowEffortRating(true);
  };

  const isPaused = activeRun.status === 'paused';
  const currentSplit = Math.floor(activeRun.distance) + 1;

  return (
    <View style={styles.activeContainer}>
      {/* Status Bar */}
      <View style={styles.statusBar}>
        <View style={[styles.statusDot, !isPaused && styles.statusDotActive]} />
        <Text style={styles.statusText}>
          {activeRun.isAutoPaused ? 'AUTO-PAUSED' : isPaused ? 'PAUSED' : 'RUNNING'}
        </Text>
        <View style={styles.statusBadges}>
          <Text style={styles.runTypeLabel}>{getRunTypeLabel(activeRun.runType)}</Text>
          <Text style={styles.activityBadge}>{getActivityLabel(activeRun.activityType)}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Timer */}
        <View style={styles.primaryStats}>
          <Text style={styles.bigTime}>{formatDuration(elapsed)}</Text>
          <View style={styles.primaryRow}>
            <View style={styles.primaryStat}>
              <Text style={styles.primaryValue}>{activeRun.distance.toFixed(2)}</Text>
              <Text style={styles.primaryUnit}>km</Text>
            </View>
            <View style={styles.primaryDivider} />
            <View style={styles.primaryStat}>
              <Text style={styles.primaryValue}>{formatPace(activeRun.avgPace)}</Text>
              <Text style={styles.primaryUnit}>avg pace /km</Text>
            </View>
          </View>
        </View>

        {/* Stats Grid */}
        <View style={styles.secondaryGrid}>
          <ActiveStatBox label="Current Pace" value={formatPace(activeRun.currentPace)} unit="/km" />
          <ActiveStatBox label="Speed" value={activeRun.currentSpeed.toFixed(1)} unit="km/h" />
          <ActiveStatBox label="Calories" value={activeRun.calories.toString()} unit="kcal" />
          <ActiveStatBox label="Elevation" value={(activeRun.elevationGain || 0).toFixed(0)} unit="m ↑" />
        </View>

        {/* Split Banner */}
        <View style={styles.splitBanner}>
          <Ionicons name="flag-outline" size={16} color={colors.brand.blue} />
          <Text style={styles.splitText}>
            KM {currentSplit} &middot; {activeRun.splits.length > 0
              ? `Last: ${formatPace(activeRun.splits[activeRun.splits.length - 1].pace)}/km`
              : 'First km in progress'}
          </Text>
        </View>

        {/* Auto-pause indicator */}
        {settings.autoPause && (
          <View style={[styles.autoPauseBar, activeRun.isAutoPaused && styles.autoPauseBarActive]}>
            <Ionicons name={activeRun.isAutoPaused ? 'pause-circle' : 'play-circle'} size={14}
              color={activeRun.isAutoPaused ? colors.status.warning : colors.text.muted} />
            <Text style={[styles.autoPauseText, activeRun.isAutoPaused && { color: colors.status.warning }]}>
              Auto-pause {activeRun.isAutoPaused ? 'active' : 'enabled'}
            </Text>
          </View>
        )}

        {/* Route Map */}
        {activeRun.route.length > 2 && (
          <View style={styles.miniMapWrap}>
            <RouteMap route={activeRun.route}
              width={SCREEN_WIDTH - spacing.xxl * 2} height={120}
              strokeColor={colors.brand.blue} strokeWidth={2.5} showDots padding={12} />
          </View>
        )}
      </ScrollView>

      {/* Controls */}
      <View style={styles.controlRow}>
        {isPaused ? (
          <>
            <Pressable onPress={resumeRun} style={[styles.controlBtn, styles.resumeBtn]}>
              <Ionicons name="play" size={36} color="#fff" />
            </Pressable>
            <Pressable onPress={handleStop} style={[styles.controlBtn, styles.stopBtn]}>
              <Ionicons name="stop" size={28} color="#fff" />
            </Pressable>
          </>
        ) : (
          <Pressable onPress={pauseRun} style={[styles.controlBtn, styles.pauseBtn]}>
            <Ionicons name="pause" size={36} color="#fff" />
          </Pressable>
        )}
      </View>

      {/* Stop Confirmation */}
      <Modal visible={showStopConfirm} transparent animationType="fade" onRequestClose={() => setShowStopConfirm(false)}>
        <View style={styles.confirmOverlay}>
          <View style={styles.confirmBox}>
            <Text style={styles.confirmTitle}>Finish {getActivityLabel(activeRun.activityType)}?</Text>
            <Text style={styles.confirmDesc}>
              {activeRun.distance.toFixed(2)} km in {formatDuration(elapsed)}
            </Text>
            <View style={styles.confirmRow}>
              <Pressable onPress={() => setShowStopConfirm(false)} style={[styles.confirmBtn, styles.confirmBtnCancel]}>
                <Text style={styles.confirmBtnCancelText}>Resume</Text>
              </Pressable>
              <Pressable onPress={handleFinish} style={[styles.confirmBtn, styles.confirmBtnFinish]}>
                <Text style={styles.confirmBtnFinishText}>Finish</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Effort Rating Modal */}
      <EffortRatingModal visible={showEffortRating}
        onSubmit={(effort) => { setShowEffortRating(false); completeRun(effort); }}
        onSkip={() => { setShowEffortRating(false); completeRun(); }}
      />
    </View>
  );
}

// ===== EFFORT RATING MODAL =====
function EffortRatingModal({ visible, onSubmit, onSkip }: {
  visible: boolean; onSubmit: (effort: number) => void; onSkip: () => void;
}) {
  const [effort, setEffort] = useState(5);
  const labels = ['', 'Very Easy', 'Easy', 'Light', 'Moderate', 'Moderate', 'Hard', 'Hard', 'Very Hard', 'Maximal', 'All Out'];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onSkip}>
      <View style={styles.confirmOverlay}>
        <View style={styles.confirmBox}>
          <Text style={styles.confirmTitle}>How did it feel?</Text>
          <Text style={styles.effortLabel}>{labels[effort]}</Text>
          <View style={styles.effortRow}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <Pressable key={n} onPress={() => setEffort(n)}
                style={[styles.effortDot, effort === n && { backgroundColor: getEffortColor(n) }]}>
                <Text style={[styles.effortDotText, effort === n && { color: '#fff' }]}>{n}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable onPress={() => onSubmit(effort)} style={[styles.confirmBtn, styles.confirmBtnFinish, { width: '100%', marginTop: spacing.lg }]}>
            <Text style={styles.confirmBtnFinishText}>Save</Text>
          </Pressable>
          <Pressable onPress={onSkip} style={{ marginTop: spacing.md }}>
            <Text style={{ color: colors.text.muted, fontSize: fontSize.sm }}>Skip</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

// ===== RUN SUMMARY VIEW =====
function RunSummaryView({ run, onClose }: { run: RunSession; onClose: () => void }) {
  const shoes = useStore((s) => s.shoes);
  const shoe = shoes.find((s) => s.id === run.shoeId);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.summaryContent}>
      <View style={styles.summaryHeader}>
        <View>
          <Text style={styles.summaryTitle}>
            {getRunTypeLabel(run.runType)} {getActivityLabel(run.activityType)}
          </Text>
          <Text style={styles.summaryDate}>{formatRunDate(run.date)}</Text>
          {run.perceivedEffort && (
            <View style={[styles.effortBadgeLg, { backgroundColor: getEffortColor(run.perceivedEffort) + '20' }]}>
              <Ionicons name="heart" size={14} color={getEffortColor(run.perceivedEffort)} />
              <Text style={[styles.effortBadgeLgText, { color: getEffortColor(run.perceivedEffort) }]}>
                Effort: {run.perceivedEffort}/10
              </Text>
            </View>
          )}
        </View>
        <Pressable onPress={onClose} style={styles.closeBtn}>
          <Ionicons name="close" size={24} color={colors.text.primary} />
        </Pressable>
      </View>

      {/* Route Map */}
      {run.route.length > 2 && (
        <Card style={styles.summaryMapCard}>
          <RouteMap route={run.route}
            width={SCREEN_WIDTH - spacing.lg * 4} height={MAP_HEIGHT}
            strokeColor={colors.brand.blue} strokeWidth={3} showDots />
        </Card>
      )}

      {/* Key Stats */}
      <View style={styles.keyStatsRow}>
        <KeyStat label="Distance" value={run.distance.toFixed(2)} unit="km" big />
        <KeyStat label="Time" value={formatDuration(run.activeDuration || run.duration)} unit="" big />
        <KeyStat label="Avg Pace" value={formatPace(run.avgPace)} unit="/km" big />
      </View>

      {/* Elevation Profile */}
      {run.route.some((p) => p.altitude !== undefined) && (
        <Card style={styles.detailCard}>
          <Text style={styles.detailTitle}>Elevation Profile</Text>
          <ElevationChart route={run.route} width={SCREEN_WIDTH - spacing.lg * 4} height={120} />
          <View style={styles.elevStats}>
            <View style={styles.elevStat}>
              <Ionicons name="arrow-up" size={14} color={colors.accent.green} />
              <Text style={styles.elevValue}>{(run.elevationGain || 0).toFixed(0)}m</Text>
            </View>
            <View style={styles.elevStat}>
              <Ionicons name="arrow-down" size={14} color={colors.status.error} />
              <Text style={styles.elevValue}>{(run.elevationLoss || 0).toFixed(0)}m</Text>
            </View>
          </View>
        </Card>
      )}

      {/* Pace Chart */}
      {run.splits.length > 1 && (
        <Card style={styles.detailCard}>
          <Text style={styles.detailTitle}>Pace Analysis</Text>
          <PaceChart splits={run.splits} width={SCREEN_WIDTH - spacing.lg * 4} height={140} />
        </Card>
      )}

      {/* Details */}
      <Card style={styles.detailCard}>
        <Text style={styles.detailTitle}>Details</Text>
        <View style={styles.detailGrid}>
          <DetailRow label="Avg Speed" value={`${run.avgSpeed.toFixed(1)} km/h`} />
          <DetailRow label="Max Speed" value={`${(run.maxSpeed || 0).toFixed(1)} km/h`} />
          <DetailRow label="Calories" value={`${run.calories} kcal`} />
          <DetailRow label="Elevation Gain" value={`${(run.elevationGain || 0).toFixed(0)} m`} />
          <DetailRow label="Elevation Loss" value={`${(run.elevationLoss || 0).toFixed(0)} m`} />
          <DetailRow label="Total Time" value={formatDuration(run.duration)} />
          <DetailRow label="Active Time" value={formatDuration(run.activeDuration || run.duration)} />
          {run.pausedTime > 0 && <DetailRow label="Paused Time" value={formatDuration(run.pausedTime)} />}
          {run.effortScore ? <DetailRow label="Effort Score" value={`${run.effortScore}/10`} /> : null}
          <DetailRow label="GPS Points" value={run.route.length.toString()} />
          <DetailRow label="Activity" value={getActivityLabel(run.activityType)} />
          {shoe && <DetailRow label="Shoe" value={shoe.name} />}
        </View>
      </Card>

      {/* Splits */}
      {run.splits.length > 0 && (
        <Card style={styles.detailCard}>
          <Text style={styles.detailTitle}>Splits</Text>
          <View style={styles.splitsHeader}>
            <Text style={[styles.splitColHead, { flex: 0.5 }]}>KM</Text>
            <Text style={[styles.splitColHead, { flex: 1 }]}>PACE</Text>
            <Text style={[styles.splitColHead, { flex: 1 }]}>TIME</Text>
          </View>
          {run.splits.map((split, i) => {
            const fastestPace = Math.min(...run.splits.map((s) => s.pace));
            const slowestPace = Math.max(...run.splits.map((s) => s.pace));
            const range = slowestPace - fastestPace || 1;
            const pct = 1 - (split.pace - fastestPace) / range;
            const barColor = pct > 0.7 ? colors.accent.green : pct > 0.3 ? colors.status.warning : colors.status.error;
            return (
              <View key={i} style={styles.splitRow}>
                <Text style={[styles.splitCol, { flex: 0.5 }]}>{split.km}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.splitCol}>{formatPace(split.pace)}/km</Text>
                  <View style={styles.splitBar}>
                    <View style={[styles.splitBarFill, { width: `${pct * 100}%`, backgroundColor: barColor }]} />
                  </View>
                </View>
                <Text style={[styles.splitCol, { flex: 1 }]}>{formatDuration(split.duration)}</Text>
              </View>
            );
          })}
        </Card>
      )}

      <Pressable onPress={onClose} style={styles.doneBtn}>
        <LinearGradient colors={[colors.brand.blue, '#1D4ED8']} style={styles.doneBtnGrad}>
          <Text style={styles.doneBtnText}>Done</Text>
        </LinearGradient>
      </Pressable>
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

function RunDetailModal({ run, onClose }: { run: RunSession; onClose: () => void }) {
  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <RunSummaryView run={run} onClose={onClose} />
        </View>
      </View>
    </Modal>
  );
}

// ===== HELPER COMPONENTS =====
function ActiveStatBox({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <View style={styles.activeStatBox}>
      <Text style={styles.activeStatLabel}>{label}</Text>
      <Text style={styles.activeStatValue}>{value}</Text>
      <Text style={styles.activeStatUnit}>{unit}</Text>
    </View>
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

function KeyStat({ label, value, unit, big }: { label: string; value: string; unit: string; big?: boolean }) {
  return (
    <View style={styles.keyStat}>
      <Text style={styles.keyStatLabel}>{label}</Text>
      <Text style={[styles.keyStatValue, big && styles.keyStatValueBig]}>{value}</Text>
      <Text style={styles.keyStatUnit}>{unit}</Text>
    </View>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

// ===== UTILITY FUNCTIONS =====
function speakCue(text: string) {
  if (Platform.OS === 'web' && 'speechSynthesis' in window) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
  }
}

function getRunTypeLabel(type?: RunType | string): string {
  return RUN_TYPES.find((t) => t.key === type)?.label || 'Easy';
}

function getActivityLabel(type?: ActivityType): string {
  return ACTIVITY_TYPES.find((a) => a.key === type)?.label || 'Run';
}

function getActivityIcon(type?: ActivityType): keyof typeof Ionicons.glyphMap {
  return ACTIVITY_TYPES.find((a) => a.key === type)?.icon || 'footsteps';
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
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined });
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
  subNav: { paddingTop: 56, backgroundColor: colors.bg.secondary, borderBottomWidth: 1, borderBottomColor: colors.border.subtle, zIndex: 10 },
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
  startCard: {
    borderRadius: radius.lg, padding: spacing.xl, marginBottom: spacing.xl,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  startInner: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  startIconWrap: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center',
    marginRight: spacing.lg,
  },
  startTextWrap: { flex: 1 },
  startTitle: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: '#fff' },
  startSub: { fontSize: fontSize.sm, color: 'rgba(255,255,255,0.7)', marginTop: 2 },

  sectionTitle: {
    fontSize: fontSize.lg, fontWeight: fontWeight.semibold,
    color: colors.text.primary, marginBottom: spacing.md,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  addBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.brand.blueBg, alignItems: 'center', justifyContent: 'center',
  },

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

  // Countdown
  countdownContainer: { flex: 1, backgroundColor: colors.bg.primary },
  countdownGrad: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  countdownLabel: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.text.muted, letterSpacing: 4, marginBottom: spacing.xl },
  countdownNum: { fontSize: 120, fontWeight: fontWeight.black, color: colors.brand.blue },
  countdownSub: { fontSize: fontSize.lg, color: colors.text.muted, marginTop: spacing.xl },

  // Active Run
  activeContainer: { flex: 1, backgroundColor: colors.bg.primary, paddingTop: 50, paddingHorizontal: spacing.lg },
  statusBar: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  statusDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.text.muted, marginRight: spacing.sm },
  statusDotActive: { backgroundColor: colors.accent.green },
  statusText: { fontSize: fontSize.sm, fontWeight: fontWeight.bold, color: colors.text.muted, letterSpacing: 2, flex: 1 },
  statusBadges: { flexDirection: 'row', gap: spacing.xs },
  runTypeLabel: {
    fontSize: fontSize.xs, color: colors.brand.blue, fontWeight: fontWeight.semibold,
    backgroundColor: colors.brand.blueBg, paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.full,
  },
  activityBadge: {
    fontSize: fontSize.xs, color: colors.accent.green, fontWeight: fontWeight.semibold,
    backgroundColor: colors.accent.greenBg, paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.full,
  },
  primaryStats: { alignItems: 'center', marginBottom: spacing.xl },
  bigTime: { fontSize: 56, fontWeight: fontWeight.black, color: colors.text.primary, letterSpacing: -2, marginBottom: spacing.md },
  primaryRow: { flexDirection: 'row', alignItems: 'center', width: '100%', justifyContent: 'center' },
  primaryStat: { alignItems: 'center', flex: 1 },
  primaryDivider: { width: 1, height: 40, backgroundColor: colors.border.default, marginHorizontal: spacing.lg },
  primaryValue: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, color: colors.text.primary },
  primaryUnit: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  secondaryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  activeStatBox: {
    width: '48%', flexGrow: 1, backgroundColor: colors.bg.card, borderRadius: radius.md,
    padding: spacing.md, borderWidth: 1, borderColor: colors.border.subtle,
  },
  activeStatLabel: { fontSize: 10, color: colors.text.muted, marginBottom: 2 },
  activeStatValue: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.text.primary },
  activeStatUnit: { fontSize: 10, color: colors.text.muted },
  splitBanner: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.brand.blueBg, borderRadius: radius.sm,
    padding: spacing.sm, paddingHorizontal: spacing.md, marginBottom: spacing.sm, gap: spacing.sm,
  },
  splitText: { fontSize: fontSize.sm, color: colors.brand.blue, fontWeight: fontWeight.medium },
  autoPauseBar: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
    paddingVertical: 4, paddingHorizontal: spacing.md, marginBottom: spacing.sm,
  },
  autoPauseBarActive: { backgroundColor: colors.status.warningBg, borderRadius: radius.sm },
  autoPauseText: { fontSize: fontSize.xs, color: colors.text.muted },
  miniMapWrap: {
    backgroundColor: colors.bg.card, borderRadius: radius.md, padding: spacing.sm,
    marginBottom: spacing.xl, borderWidth: 1, borderColor: colors.border.subtle,
  },
  controlRow: {
    flexDirection: 'row', justifyContent: 'center', gap: spacing.xxl,
    paddingBottom: spacing.xxl, paddingTop: spacing.md,
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: colors.bg.primary,
  },
  controlBtn: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
  pauseBtn: { backgroundColor: colors.status.warning },
  resumeBtn: { backgroundColor: colors.accent.green },
  stopBtn: { backgroundColor: colors.status.error, width: 64, height: 64, borderRadius: 32 },

  // Effort rating
  effortLabel: { fontSize: fontSize.lg, color: colors.text.primary, fontWeight: fontWeight.semibold, marginBottom: spacing.md },
  effortRow: { flexDirection: 'row', gap: 4 },
  effortDot: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: colors.bg.elevated,
    alignItems: 'center', justifyContent: 'center',
  },
  effortDotText: { fontSize: fontSize.xs, fontWeight: fontWeight.bold, color: colors.text.muted },
  effortBadgeLg: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.full, marginTop: spacing.sm, alignSelf: 'flex-start' },
  effortBadgeLgText: { fontSize: fontSize.xs, fontWeight: fontWeight.semibold },

  // Stop confirm
  confirmOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center', padding: spacing.xxl },
  confirmBox: { backgroundColor: colors.bg.card, borderRadius: radius.xl, padding: spacing.xxl, width: '100%', alignItems: 'center' },
  confirmTitle: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.text.primary, marginBottom: spacing.sm },
  confirmDesc: { fontSize: fontSize.md, color: colors.text.muted, marginBottom: spacing.xl },
  confirmRow: { flexDirection: 'row', gap: spacing.md, width: '100%' },
  confirmBtn: { flex: 1, paddingVertical: spacing.lg, borderRadius: radius.md, alignItems: 'center' },
  confirmBtnCancel: { backgroundColor: colors.bg.elevated },
  confirmBtnFinish: { backgroundColor: colors.accent.green },
  confirmBtnCancelText: { color: colors.text.primary, fontWeight: fontWeight.semibold, fontSize: fontSize.md },
  confirmBtnFinishText: { color: colors.text.inverse, fontWeight: fontWeight.semibold, fontSize: fontSize.md },

  // Summary
  summaryContent: { padding: spacing.lg, paddingTop: 60 },
  summaryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.xl },
  summaryTitle: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, color: colors.text.primary },
  summaryDate: { fontSize: fontSize.md, color: colors.text.muted, marginTop: 4 },
  closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.bg.card, alignItems: 'center', justifyContent: 'center' },
  summaryMapCard: { marginBottom: spacing.xl, padding: spacing.sm },
  keyStatsRow: {
    flexDirection: 'row', backgroundColor: colors.bg.card, borderRadius: radius.lg,
    padding: spacing.xl, marginBottom: spacing.lg,
    borderWidth: 1, borderColor: colors.border.subtle,
  },
  keyStat: { flex: 1, alignItems: 'center' },
  keyStatLabel: { fontSize: fontSize.xs, color: colors.text.muted, marginBottom: spacing.xs },
  keyStatValue: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.text.primary },
  keyStatValueBig: { fontSize: fontSize.xxl },
  keyStatUnit: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  detailCard: { marginBottom: spacing.lg },
  detailTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, color: colors.text.primary, marginBottom: spacing.md },
  detailGrid: { gap: spacing.sm },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border.subtle },
  detailLabel: { fontSize: fontSize.sm, color: colors.text.muted },
  detailValue: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.text.primary },
  elevStats: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xl, marginTop: spacing.sm },
  elevStat: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  elevValue: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.text.primary },
  splitsHeader: { flexDirection: 'row', paddingBottom: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border.default, marginBottom: spacing.sm },
  splitColHead: { fontSize: fontSize.xs, color: colors.text.muted, fontWeight: fontWeight.bold },
  splitRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
  splitCol: { fontSize: fontSize.sm, color: colors.text.primary, fontWeight: fontWeight.medium },
  splitBar: { height: 3, backgroundColor: colors.bg.elevated, borderRadius: 2, marginTop: 4, overflow: 'hidden' },
  splitBarFill: { height: '100%', borderRadius: 2 },
  doneBtn: { marginTop: spacing.md },
  doneBtnGrad: { borderRadius: radius.md, paddingVertical: spacing.lg, alignItems: 'center' },
  doneBtnText: { color: '#fff', fontWeight: fontWeight.bold, fontSize: fontSize.lg },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: colors.bg.primary, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.lg, maxHeight: '95%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  modalTitle: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.text.primary },
});
