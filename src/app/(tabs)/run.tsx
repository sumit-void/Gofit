import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, Pressable, Modal, Dimensions,
  Platform, Vibration,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../lib/store';
import { Card, StatCard, RouteMap } from '../../components/ui';
import { formatDuration, formatPace } from '../../lib/calculators';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';
import { RunSession, RunType } from '../../lib/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const MAP_HEIGHT = 200;

const RUN_TYPES: { key: RunType; label: string; icon: keyof typeof Ionicons.glyphMap; desc: string }[] = [
  { key: 'easy', label: 'Easy Run', icon: 'walk-outline', desc: 'Relaxed pace' },
  { key: 'tempo', label: 'Tempo', icon: 'speedometer-outline', desc: 'Sustained effort' },
  { key: 'interval', label: 'Intervals', icon: 'pulse-outline', desc: 'High intensity bursts' },
  { key: 'long', label: 'Long Run', icon: 'trail-sign-outline', desc: 'Distance focused' },
  { key: 'race', label: 'Race', icon: 'trophy-outline', desc: 'Competition pace' },
  { key: 'fartlek', label: 'Fartlek', icon: 'shuffle-outline', desc: 'Speed play' },
];

export default function RunScreen() {
  const activeRun = useStore((s) => s.activeRun);
  const runs = useStore((s) => s.runs);
  const startRun = useStore((s) => s.startRun);

  const [countdown, setCountdown] = useState<number | null>(null);
  const [selectedType, setSelectedType] = useState<RunType>('easy');
  const [showDetail, setShowDetail] = useState<RunSession | null>(null);
  const [showSummary, setShowSummary] = useState<RunSession | null>(null);
  const prevRunsRef = useRef(runs.length);

  useEffect(() => {
    if (runs.length > prevRunsRef.current) {
      setShowSummary(runs[0]);
    }
    prevRunsRef.current = runs.length;
  }, [runs.length]);

  const handleStartRun = useCallback(() => {
    setCountdown(3);
  }, []);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) {
      setCountdown(null);
      startRun(selectedType);
      return;
    }
    const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown, selectedType, startRun]);

  if (countdown !== null) {
    return <CountdownOverlay count={countdown} />;
  }

  if (activeRun) {
    return <ActiveRunView />;
  }

  if (showSummary) {
    return (
      <RunSummaryView
        run={showSummary}
        onClose={() => setShowSummary(null)}
      />
    );
  }

  const totalDistance = runs.reduce((s, r) => s + r.distance, 0);
  const totalRuns = runs.length;
  const totalDuration = runs.reduce((s, r) => s + (r.activeDuration || r.duration), 0);
  const bestPace = runs.length > 0
    ? Math.min(...runs.filter((r) => r.avgPace > 0).map((r) => r.avgPace))
    : 0;
  const longestRun = runs.length > 0
    ? Math.max(...runs.map((r) => r.distance))
    : 0;

  const thisWeekRuns = runs.filter((r) => {
    const d = new Date(r.date);
    const weekAgo = new Date(Date.now() - 7 * 86400000);
    return d >= weekAgo;
  });
  const weekDistance = thisWeekRuns.reduce((s, r) => s + r.distance, 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.screenTitle}>Run</Text>

      {/* Start Run Button */}
      <Pressable onPress={handleStartRun} style={({ pressed }) => [pressed && { opacity: 0.9 }]}>
        <LinearGradient
          colors={[colors.brand.blue, '#1D4ED8']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.startCard}
        >
          <View style={styles.startInner}>
            <View style={styles.startIconWrap}>
              <Ionicons name="play" size={32} color="#fff" />
            </View>
            <View style={styles.startTextWrap}>
              <Text style={styles.startTitle}>Start Run</Text>
              <Text style={styles.startSub}>GPS tracking with live stats</Text>
            </View>
          </View>
          <View style={styles.startChevron}>
            <Ionicons name="chevron-forward" size={24} color="rgba(255,255,255,0.6)" />
          </View>
        </LinearGradient>
      </Pressable>

      {/* Run Type Selector */}
      <Text style={styles.sectionTitle}>Run Type</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeScroll}>
        {RUN_TYPES.map((t) => (
          <Pressable
            key={t.key}
            onPress={() => setSelectedType(t.key)}
            style={[styles.typeCard, selectedType === t.key && styles.typeCardActive]}
          >
            <Ionicons
              name={t.icon}
              size={22}
              color={selectedType === t.key ? colors.brand.blue : colors.text.muted}
            />
            <Text style={[styles.typeLabel, selectedType === t.key && styles.typeLabelActive]}>
              {t.label}
            </Text>
            <Text style={styles.typeDesc}>{t.desc}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* This Week Summary */}
      <Text style={styles.sectionTitle}>This Week</Text>
      <View style={styles.weekRow}>
        <View style={styles.weekStat}>
          <Text style={styles.weekValue}>{weekDistance.toFixed(1)}</Text>
          <Text style={styles.weekUnit}>km</Text>
          <Text style={styles.weekLabel}>Distance</Text>
        </View>
        <View style={styles.weekDivider} />
        <View style={styles.weekStat}>
          <Text style={styles.weekValue}>{thisWeekRuns.length}</Text>
          <Text style={styles.weekUnit}>runs</Text>
          <Text style={styles.weekLabel}>Activities</Text>
        </View>
        <View style={styles.weekDivider} />
        <View style={styles.weekStat}>
          <Text style={styles.weekValue}>
            {formatDuration(thisWeekRuns.reduce((s, r) => s + (r.activeDuration || r.duration), 0))}
          </Text>
          <Text style={styles.weekUnit}>&nbsp;</Text>
          <Text style={styles.weekLabel}>Time</Text>
        </View>
      </View>

      {/* Stats Grid */}
      <Text style={styles.sectionTitle}>All Time</Text>
      <View style={styles.statsGrid}>
        <MiniStat label="Distance" value={`${totalDistance.toFixed(1)} km`} icon="map-outline" color={colors.brand.blue} />
        <MiniStat label="Runs" value={totalRuns.toString()} icon="footsteps-outline" color={colors.accent.green} />
        <MiniStat label="Time" value={formatDuration(totalDuration)} icon="time-outline" color={colors.status.warning} />
        <MiniStat label="Best Pace" value={bestPace > 0 ? `${formatPace(bestPace)}/km` : '--'} icon="trophy-outline" color="#8B5CF6" />
      </View>

      {/* Run History */}
      {runs.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Recent Runs</Text>
          {runs.slice(0, 15).map((r) => (
            <Pressable key={r.id} onPress={() => setShowDetail(r)}>
              <Card style={styles.historyCard}>
                <View style={styles.historyTop}>
                  <View style={styles.historyLeft}>
                    <View style={styles.historyIconWrap}>
                      <Ionicons name="footsteps" size={18} color={colors.brand.blue} />
                    </View>
                    <View>
                      <Text style={styles.historyTitle}>
                        {getRunTypeLabel(r.runType)} Run
                      </Text>
                      <Text style={styles.historyDate}>{formatRunDate(r.date)}</Text>
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.text.muted} />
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
                      width={SCREEN_WIDTH - spacing.lg * 2 - spacing.lg * 2}
                      height={80}
                      strokeColor={colors.brand.blue}
                      strokeWidth={2}
                      showDots
                      padding={10}
                    />
                  </View>
                )}
              </Card>
            </Pressable>
          ))}
        </>
      )}

      <View style={{ height: 40 }} />

      {/* Run Detail Modal */}
      {showDetail && (
        <RunDetailModal run={showDetail} onClose={() => setShowDetail(null)} />
      )}
    </ScrollView>
  );
}

function CountdownOverlay({ count }: { count: number }) {
  return (
    <View style={styles.countdownContainer}>
      <LinearGradient
        colors={[colors.brand.blue + '40', colors.bg.primary]}
        style={styles.countdownGrad}
      >
        <Text style={styles.countdownLabel}>GET READY</Text>
        <Text style={styles.countdownNum}>{count === 0 ? 'GO!' : count}</Text>
        <Text style={styles.countdownSub}>
          {count > 0 ? 'Starting in...' : 'Let\'s go!'}
        </Text>
      </LinearGradient>
    </View>
  );
}

function ActiveRunView() {
  const activeRun = useStore((s) => s.activeRun)!;
  const updateRunPosition = useStore((s) => s.updateRunPosition);
  const pauseRun = useStore((s) => s.pauseRun);
  const resumeRun = useStore((s) => s.resumeRun);
  const completeRun = useStore((s) => s.completeRun);

  const [elapsed, setElapsed] = useState(0);
  const [showStopConfirm, setShowStopConfirm] = useState(false);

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

  useEffect(() => {
    if (activeRun.status !== 'active') return;
    let watchId: any;

    const startTracking = async () => {
      if (Platform.OS === 'web') {
        if ('geolocation' in navigator) {
          watchId = navigator.geolocation.watchPosition(
            (pos) => updateRunPosition(
              pos.coords.latitude,
              pos.coords.longitude,
              pos.coords.altitude ?? undefined,
              pos.coords.speed ?? undefined
            ),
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
            (loc: any) => updateRunPosition(
              loc.coords.latitude,
              loc.coords.longitude,
              loc.coords.altitude ?? undefined,
              loc.coords.speed ?? undefined
            )
          );
        } catch {}
      }
    };

    startTracking();
    return () => {
      if (watchId) {
        if (Platform.OS === 'web' && 'geolocation' in navigator) {
          navigator.geolocation.clearWatch(watchId);
        } else if (watchId?.remove) {
          watchId.remove();
        }
      }
    };
  }, [activeRun.status, updateRunPosition]);

  const handleStop = () => {
    if (activeRun.distance < 0.01 && elapsed < 10) {
      completeRun();
      return;
    }
    setShowStopConfirm(true);
  };

  const isPaused = activeRun.status === 'paused';
  const currentSplit = Math.floor(activeRun.distance) + 1;

  return (
    <View style={styles.activeContainer}>
      {/* Status Bar */}
      <View style={styles.statusBar}>
        <View style={[styles.statusDot, !isPaused && styles.statusDotActive]} />
        <Text style={styles.statusText}>
          {isPaused ? 'PAUSED' : 'RUNNING'}
        </Text>
        <Text style={styles.runTypeLabel}>
          {getRunTypeLabel(activeRun.runType)}
        </Text>
      </View>

      {/* Primary Stats */}
      <View style={styles.primaryStats}>
        <Text style={styles.bigTime}>{formatDuration(elapsed)}</Text>
        <View style={styles.primaryRow}>
          <View style={styles.primaryStat}>
            <Text style={styles.primaryValue}>
              {activeRun.distance.toFixed(2)}
            </Text>
            <Text style={styles.primaryUnit}>km</Text>
          </View>
          <View style={styles.primaryDivider} />
          <View style={styles.primaryStat}>
            <Text style={styles.primaryValue}>
              {formatPace(activeRun.avgPace)}
            </Text>
            <Text style={styles.primaryUnit}>avg pace /km</Text>
          </View>
        </View>
      </View>

      {/* Secondary Stats Grid */}
      <View style={styles.secondaryGrid}>
        <ActiveStatBox label="Current Pace" value={formatPace(activeRun.currentPace)} unit="/km" />
        <ActiveStatBox label="Speed" value={activeRun.currentSpeed.toFixed(1)} unit="km/h" />
        <ActiveStatBox label="Calories" value={activeRun.calories.toString()} unit="kcal" />
        <ActiveStatBox label="Elevation" value={activeRun.elevationGain.toFixed(0)} unit="m" />
      </View>

      {/* Current Split */}
      <View style={styles.splitBanner}>
        <Ionicons name="flag-outline" size={16} color={colors.brand.blue} />
        <Text style={styles.splitText}>
          KM {currentSplit} &middot; {activeRun.splits.length > 0
            ? `Last: ${formatPace(activeRun.splits[activeRun.splits.length - 1].pace)}/km`
            : 'First km in progress'}
        </Text>
      </View>

      {/* Route Mini Map */}
      {activeRun.route.length > 2 && (
        <View style={styles.miniMapWrap}>
          <RouteMap
            route={activeRun.route}
            width={SCREEN_WIDTH - spacing.xxl * 2}
            height={120}
            strokeColor={colors.brand.blue}
            strokeWidth={2.5}
            showDots
            padding={12}
          />
        </View>
      )}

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
          <>
            <Pressable onPress={pauseRun} style={[styles.controlBtn, styles.pauseBtn]}>
              <Ionicons name="pause" size={36} color="#fff" />
            </Pressable>
          </>
        )}
      </View>

      {/* Stop Confirmation */}
      <Modal visible={showStopConfirm} transparent animationType="fade">
        <View style={styles.confirmOverlay}>
          <View style={styles.confirmBox}>
            <Text style={styles.confirmTitle}>Finish Run?</Text>
            <Text style={styles.confirmDesc}>
              {activeRun.distance.toFixed(2)} km in {formatDuration(elapsed)}
            </Text>
            <View style={styles.confirmRow}>
              <Pressable
                onPress={() => setShowStopConfirm(false)}
                style={[styles.confirmBtn, styles.confirmBtnCancel]}
              >
                <Text style={styles.confirmBtnCancelText}>Resume</Text>
              </Pressable>
              <Pressable
                onPress={() => { setShowStopConfirm(false); completeRun(); }}
                style={[styles.confirmBtn, styles.confirmBtnFinish]}
              >
                <Text style={styles.confirmBtnFinishText}>Finish</Text>
              </Pressable>
            </View>
            <Pressable
              onPress={() => { setShowStopConfirm(false); completeRun(); }}
              style={styles.discardBtn}
            >
              <Text style={styles.discardText}>Discard Run</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function RunSummaryView({ run, onClose }: { run: RunSession; onClose: () => void }) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.summaryContent}>
      {/* Header */}
      <View style={styles.summaryHeader}>
        <View>
          <Text style={styles.summaryTitle}>
            {getRunTypeLabel(run.runType)} Run
          </Text>
          <Text style={styles.summaryDate}>{formatRunDate(run.date)}</Text>
        </View>
        <Pressable onPress={onClose} style={styles.closeBtn}>
          <Ionicons name="close" size={24} color={colors.text.primary} />
        </Pressable>
      </View>

      {/* Route Map */}
      {run.route.length > 2 && (
        <Card style={styles.summaryMapCard}>
          <RouteMap
            route={run.route}
            width={SCREEN_WIDTH - spacing.lg * 2 - spacing.lg * 2}
            height={MAP_HEIGHT}
            strokeColor={colors.brand.blue}
            strokeWidth={3}
            showDots
          />
        </Card>
      )}

      {/* Key Stats */}
      <View style={styles.keyStatsRow}>
        <KeyStat label="Distance" value={run.distance.toFixed(2)} unit="km" big />
        <KeyStat label="Time" value={formatDuration(run.activeDuration || run.duration)} unit="" big />
        <KeyStat label="Avg Pace" value={formatPace(run.avgPace)} unit="/km" big />
      </View>

      {/* Detailed Stats */}
      <Card style={styles.detailCard}>
        <Text style={styles.detailTitle}>Details</Text>
        <View style={styles.detailGrid}>
          <DetailRow label="Avg Speed" value={`${run.avgSpeed.toFixed(1)} km/h`} />
          <DetailRow label="Max Speed" value={`${(run.maxSpeed || 0).toFixed(1)} km/h`} />
          <DetailRow label="Calories" value={`${run.calories} kcal`} />
          <DetailRow label="Elevation Gain" value={`${(run.elevationGain || 0).toFixed(0)} m`} />
          <DetailRow label="Total Time" value={formatDuration(run.duration)} />
          <DetailRow label="Active Time" value={formatDuration(run.activeDuration || run.duration)} />
          {run.pausedTime > 0 && (
            <DetailRow label="Paused Time" value={formatDuration(run.pausedTime)} />
          )}
          <DetailRow label="GPS Points" value={run.route.length.toString()} />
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
            const barColor = pct > 0.7 ? colors.accent.green
              : pct > 0.3 ? colors.status.warning
              : colors.status.error;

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

      {/* Done Button */}
      <Pressable onPress={onClose} style={styles.doneBtn}>
        <LinearGradient
          colors={[colors.brand.blue, '#1D4ED8']}
          style={styles.doneBtnGrad}
        >
          <Text style={styles.doneBtnText}>Done</Text>
        </LinearGradient>
      </Pressable>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

function RunDetailModal({ run, onClose }: { run: RunSession; onClose: () => void }) {
  return (
    <Modal visible animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <RunSummaryView run={run} onClose={onClose} />
        </View>
      </View>
    </Modal>
  );
}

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

function getRunTypeLabel(type?: RunType | string): string {
  const found = RUN_TYPES.find((t) => t.key === type);
  return found?.label || 'Easy';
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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.primary },
  content: { padding: spacing.lg, paddingTop: 60 },
  screenTitle: {
    fontSize: fontSize.xxxl,
    fontWeight: fontWeight.bold,
    color: colors.text.primary,
    marginBottom: spacing.xxl,
  },

  // Start Card
  startCard: {
    borderRadius: radius.lg,
    padding: spacing.xl,
    marginBottom: spacing.xxl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  startInner: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  startIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.lg,
  },
  startTextWrap: { flex: 1 },
  startTitle: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: '#fff' },
  startSub: { fontSize: fontSize.sm, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  startChevron: { marginLeft: spacing.md },

  // Run Type Selector
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  typeScroll: { marginBottom: spacing.xxl },
  typeCard: {
    width: 100,
    backgroundColor: colors.bg.card,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginRight: spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  typeCardActive: {
    borderColor: colors.brand.blue,
    backgroundColor: colors.brand.blueBg,
  },
  typeLabel: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: spacing.sm, fontWeight: fontWeight.semibold },
  typeLabelActive: { color: colors.brand.blue },
  typeDesc: { fontSize: 9, color: colors.text.muted, marginTop: 2, textAlign: 'center' },

  // Week Summary
  weekRow: {
    flexDirection: 'row',
    backgroundColor: colors.bg.card,
    borderRadius: radius.lg,
    padding: spacing.xl,
    marginBottom: spacing.xxl,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  weekStat: { flex: 1, alignItems: 'center' },
  weekDivider: { width: 1, backgroundColor: colors.border.subtle, marginHorizontal: spacing.md },
  weekValue: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, color: colors.text.primary },
  weekUnit: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  weekLabel: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: spacing.xs },

  // Stats Grid
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.xxl,
  },
  miniStatCard: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: colors.bg.card,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    gap: spacing.xs,
  },
  miniStatValue: { fontSize: fontSize.md, fontWeight: fontWeight.bold, color: colors.text.primary },
  miniStatLabel: { fontSize: fontSize.xs, color: colors.text.muted },

  // History
  historyCard: { marginBottom: spacing.md },
  historyTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  historyLeft: { flexDirection: 'row', alignItems: 'center' },
  historyIconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.brand.blueBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  historyTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  historyDate: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  historyStats: { flexDirection: 'row', justifyContent: 'space-between' },
  historyStat: { alignItems: 'center' },
  historyStatValue: { fontSize: fontSize.sm, fontWeight: fontWeight.bold, color: colors.text.primary },
  historyStatLabel: { fontSize: 10, color: colors.text.muted, marginTop: 2 },
  historyMapWrap: {
    marginTop: spacing.md,
    backgroundColor: colors.bg.elevated,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },

  // Countdown
  countdownContainer: { flex: 1, backgroundColor: colors.bg.primary },
  countdownGrad: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownLabel: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.text.muted,
    letterSpacing: 4,
    marginBottom: spacing.xl,
  },
  countdownNum: {
    fontSize: 120,
    fontWeight: fontWeight.black,
    color: colors.brand.blue,
  },
  countdownSub: {
    fontSize: fontSize.lg,
    color: colors.text.muted,
    marginTop: spacing.xl,
  },

  // Active Run
  activeContainer: {
    flex: 1,
    backgroundColor: colors.bg.primary,
    paddingTop: 50,
    paddingHorizontal: spacing.lg,
  },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.text.muted,
    marginRight: spacing.sm,
  },
  statusDotActive: { backgroundColor: colors.accent.green },
  statusText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.text.muted,
    letterSpacing: 2,
    flex: 1,
  },
  runTypeLabel: {
    fontSize: fontSize.xs,
    color: colors.brand.blue,
    fontWeight: fontWeight.semibold,
    backgroundColor: colors.brand.blueBg,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
  },

  primaryStats: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  bigTime: {
    fontSize: 56,
    fontWeight: fontWeight.black,
    color: colors.text.primary,
    letterSpacing: -2,
    marginBottom: spacing.md,
  },
  primaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    justifyContent: 'center',
  },
  primaryStat: { alignItems: 'center', flex: 1 },
  primaryDivider: {
    width: 1,
    height: 40,
    backgroundColor: colors.border.default,
    marginHorizontal: spacing.lg,
  },
  primaryValue: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    color: colors.text.primary,
  },
  primaryUnit: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },

  secondaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  activeStatBox: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: colors.bg.card,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  activeStatLabel: { fontSize: 10, color: colors.text.muted, marginBottom: 2 },
  activeStatValue: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.text.primary },
  activeStatUnit: { fontSize: 10, color: colors.text.muted },

  splitBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.brand.blueBg,
    borderRadius: radius.sm,
    padding: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  splitText: { fontSize: fontSize.sm, color: colors.brand.blue, fontWeight: fontWeight.medium },

  miniMapWrap: {
    backgroundColor: colors.bg.card,
    borderRadius: radius.md,
    padding: spacing.sm,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },

  controlRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xxl,
    paddingBottom: spacing.xxl,
  },
  controlBtn: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pauseBtn: { backgroundColor: colors.status.warning },
  resumeBtn: { backgroundColor: colors.accent.green },
  stopBtn: {
    backgroundColor: colors.status.error,
    width: 64,
    height: 64,
    borderRadius: 32,
  },

  // Stop Confirmation
  confirmOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xxl,
  },
  confirmBox: {
    backgroundColor: colors.bg.card,
    borderRadius: radius.xl,
    padding: spacing.xxl,
    width: '100%',
    alignItems: 'center',
  },
  confirmTitle: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.text.primary, marginBottom: spacing.sm },
  confirmDesc: { fontSize: fontSize.md, color: colors.text.muted, marginBottom: spacing.xl },
  confirmRow: { flexDirection: 'row', gap: spacing.md, width: '100%' },
  confirmBtn: {
    flex: 1,
    paddingVertical: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  confirmBtnCancel: { backgroundColor: colors.bg.elevated },
  confirmBtnFinish: { backgroundColor: colors.accent.green },
  confirmBtnCancelText: { color: colors.text.primary, fontWeight: fontWeight.semibold, fontSize: fontSize.md },
  confirmBtnFinishText: { color: colors.text.inverse, fontWeight: fontWeight.semibold, fontSize: fontSize.md },
  discardBtn: { marginTop: spacing.lg },
  discardText: { color: colors.status.error, fontSize: fontSize.sm },

  // Summary
  summaryContent: { padding: spacing.lg, paddingTop: 60 },
  summaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.xl,
  },
  summaryTitle: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, color: colors.text.primary },
  summaryDate: { fontSize: fontSize.md, color: colors.text.muted, marginTop: 4 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.bg.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryMapCard: { marginBottom: spacing.xl, padding: spacing.sm },

  keyStatsRow: {
    flexDirection: 'row',
    backgroundColor: colors.bg.card,
    borderRadius: radius.lg,
    padding: spacing.xl,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  keyStat: { flex: 1, alignItems: 'center' },
  keyStatLabel: { fontSize: fontSize.xs, color: colors.text.muted, marginBottom: spacing.xs },
  keyStatValue: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.text.primary },
  keyStatValueBig: { fontSize: fontSize.xxl },
  keyStatUnit: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },

  detailCard: { marginBottom: spacing.lg },
  detailTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, color: colors.text.primary, marginBottom: spacing.md },
  detailGrid: { gap: spacing.sm },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  detailLabel: { fontSize: fontSize.sm, color: colors.text.muted },
  detailValue: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.text.primary },

  splitsHeader: {
    flexDirection: 'row',
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.default,
    marginBottom: spacing.sm,
  },
  splitColHead: { fontSize: fontSize.xs, color: colors.text.muted, fontWeight: fontWeight.bold },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  splitCol: { fontSize: fontSize.sm, color: colors.text.primary, fontWeight: fontWeight.medium },
  splitBar: {
    height: 3,
    backgroundColor: colors.bg.elevated,
    borderRadius: 2,
    marginTop: 4,
    overflow: 'hidden',
  },
  splitBarFill: {
    height: '100%',
    borderRadius: 2,
  },

  doneBtn: { marginTop: spacing.md },
  doneBtnGrad: {
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  doneBtnText: { color: '#fff', fontWeight: fontWeight.bold, fontSize: fontSize.lg },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalContent: {
    backgroundColor: colors.bg.primary,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: '95%',
  },
});
