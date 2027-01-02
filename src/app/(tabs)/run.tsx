import { useCallback, useEffect, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable } from '../../components/ui';
import { ActiveRun } from '../../components/run/ActiveRun';
import { Countdown } from '../../components/run/Countdown';
import { RunSummary } from '../../components/run/RunSummary';
import { activityNoun } from '../../lib/activities';
import { haptics } from '../../lib/haptics';
import { speak } from '../../lib/runCues';
import { prepareTracking, startTracking, stopTracking } from '../../lib/runTracking';
import { useStore } from '../../lib/store';
import { colors, fontSize, fontWeight, spacing } from '../../lib/theme';
import { ActivityType, RunType } from '../../lib/types';
import { PROBLEMS, RunHomeTab } from '../../components/run/RunHome';
import { PRsTab } from '../../components/run/RecordsTab';
import { GoalsTab } from '../../components/run/GoalsTab';
import { GearTab } from '../../components/run/GearTab';
import { AchievementsTab } from '../../components/run/BadgesTab';
import { SettingsTab } from '../../components/run/SettingsTab';

type TabView = 'home' | 'prs' | 'goals' | 'gear' | 'achievements' | 'settings';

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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.primary },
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
});
