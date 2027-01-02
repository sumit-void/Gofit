import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useKeepAwake } from 'expo-keep-awake';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bar, HoldButton, MapExplorer, Pressable, RouteMap } from '../ui';
import { SaveActivity } from './SaveActivity';
import { activityNoun } from '../../lib/activities';
import { formatDuration, formatPace } from '../../lib/calculators';
import { haptics } from '../../lib/haptics';
import { intervalAt } from '../../lib/intervals';
import { speak } from '../../lib/runCues';
import { activeSeconds, MAX_ACCURACY_M } from '../../lib/runEngine';
import { startTracking } from '../../lib/runTracking';
import { useStore } from '../../lib/store';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';

export function ActiveRun() {
  useKeepAwake();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const run = useStore((s) => s.activeRun)!;
  const accuracy = useStore((s) => s.gpsAccuracy);
  const swapRide = useStore((s) => s.swapRide);
  const pauseRun = useStore((s) => s.pauseRun);
  const resumeRun = useStore((s) => s.resumeRun);
  const [now, setNow] = useState(Date.now());
  const [mapHeight, setMapHeight] = useState(0);
  const [saving, setSaving] = useState(false);
  const [explore, setExplore] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => { startTracking().catch(() => {}); }, []);

  if (saving) return <SaveActivity onBack={() => setSaving(false)} />;

  const paused = run.status === 'paused';
  const elapsed = activeSeconds(run, Math.max(now, Date.now()));
  const isRide = run.activityType === 'bike';
  const hasFix = accuracy !== null && accuracy <= MAX_ACCURACY_M;
  const kmDone = run.distance - run.splits.length;
  const status = paused ? 'Paused' : run.inVehicle ? 'In a vehicle?' : run.isAutoPaused ? 'Auto-paused' : !hasFix ? 'Searching for GPS' : 'Recording';
  const statusColor = paused || run.isAutoPaused || !hasFix ? colors.status.warning : colors.accent.green;

  const interval = run.intervals ? intervalAt(run.intervals, elapsed) : null;

  const pause = () => { haptics.pause(); pauseRun(); speak('Paused'); };
  const resume = () => { haptics.resume(); resumeRun(); speak('Resumed'); startTracking().catch(() => {}); };

  return (
    <View style={styles.root}>
      <View style={styles.map} onLayout={(e) => setMapHeight(e.nativeEvent.layout.height)}>
        {run.route.length > 0
          ? <Pressable onPress={() => setExplore(true)} accessibilityLabel="Open map"><RouteMap rounded={0} route={run.route} width={width} height={Math.max(0, mapHeight - 24)} follow={!paused} strokeWidth={5} /></Pressable>
          : (
            <View style={styles.noMap}>
              <Ionicons name="navigate-circle-outline" size={44} color={colors.text.muted} />
              <Text style={styles.noMapText}>
                {hasFix ? 'Start moving to draw your route' : 'Finding your location. Open sky helps.'}
              </Text>
            </View>
          )}
        <View style={[styles.topBar, { top: insets.top + spacing.sm }]}>
          <View style={styles.pill}>
            <View style={[styles.dot, { backgroundColor: statusColor }]} />
            <Text style={styles.pillText}>{status}</Text>
          </View>
          <View style={styles.pill}>
            <Ionicons name="cellular" size={13} color={hasFix ? (accuracy <= 12 ? colors.accent.green : colors.status.warning) : colors.text.muted} />
            <Text style={styles.pillText}>GPS {accuracy === null ? '--' : `±${Math.round(accuracy)}m`}</Text>
          </View>
        </View>
      </View>

      {explore && <MapExplorer route={run.route} live onClose={() => setExplore(false)} />}

      <View style={[styles.panel, { paddingBottom: insets.bottom + spacing.lg }]}>
        {run.inVehicle && (
          <View style={styles.ride}>
            <Ionicons name="train" size={24} color={colors.status.warning} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rideTitle}>Looks like you're in a vehicle</Text>
              <Text style={styles.rideText}>Paused. I'll carry on when you're {isRide ? 'riding' : 'on foot'} again.</Text>
              <Pressable onPress={() => { haptics.resume(); swapRide(); }} style={styles.rideBtn}><Text style={styles.rideBtnText}>{isRide ? 'I\'m still riding' : 'No, I\'m on foot'}</Text></Pressable>
            </View>
          </View>
        )}
        <Text style={styles.time}>{formatDuration(elapsed)}</Text>
        <View style={styles.row}>
          <Metric big value={run.distance.toFixed(2)} label="Distance (km)" />
          <Metric
            big
            value={isRide ? run.avgSpeed.toFixed(1) : formatPace(run.avgPace)}
            label={isRide ? 'Avg speed (km/h)' : 'Avg pace (/km)'}
          />
        </View>
        <View style={[styles.row, styles.minor]}>
          <Metric value={isRide ? run.currentSpeed.toFixed(1) : formatPace(run.currentPace)} label={isRide ? 'Speed now' : 'Pace now'} />
          <Metric value={`${Math.round(run.elevationGain)} m`} label="Climb" />
          <Metric value={`${run.calories}`} label="kcal" />
        </View>

        {interval && (
          <View style={[styles.interval, interval.step?.type === 'run' && styles.intervalFast]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.intervalLabel}>{interval.step?.label ?? 'Session complete'}</Text>
              <Text style={styles.intervalNext}>{interval.next ? `Next: ${interval.next.label}` : interval.step ? 'Last part' : 'Finish when you like'}</Text>
            </View>
            {interval.step && <Text style={styles.intervalTime}>{formatDuration(interval.left)}</Text>}
          </View>
        )}
        {!!run.goalPace && run.currentPace > 0 && (
          <Text style={[styles.paceHint, { color: Math.abs(run.currentPace - run.goalPace) < 0.17 ? colors.accent.greenLight : colors.status.warning }]}>
            {run.currentPace > run.goalPace + 0.17 ? `Speed up a little, aim for ${formatPace(run.goalPace)}`
              : run.currentPace < run.goalPace - 0.17 ? `Ease off, aim for ${formatPace(run.goalPace)}` : 'Right on pace'}
          </Text>
        )}
        <View style={styles.kmRow}>
          <Text style={styles.kmText}>{run.goalKm ? 'Goal' : `KM ${run.splits.length + 1}`}</Text>
          <View style={{ flex: 1 }}>
            <Bar progress={run.goalKm ? run.distance / run.goalKm : kmDone} color={run.goalKm && run.distance >= run.goalKm ? colors.accent.green : colors.brand.blue} height={6} />
          </View>
          <Text style={styles.kmText}>
            {run.goalKm ? (run.distance >= run.goalKm ? 'Reached' : `${(run.goalKm - run.distance).toFixed(2)} km left`) : run.splits.length ? `Last ${formatPace(run.splits[run.splits.length - 1].pace)}` : `${Math.round((1 - kmDone) * 1000)} m to go`}
          </Text>
        </View>

        <View style={styles.controls}>
          {paused ? (
            <>
              <View style={styles.controlWrap}>
                <Pressable onPress={resume} haptic="none" style={[styles.control, { backgroundColor: colors.accent.green }]} accessibilityLabel="Resume">
                  <Ionicons name="play" size={34} color="#fff" style={{ marginLeft: 4 }} />
                </Pressable>
                <Text style={styles.controlLabel}>Resume</Text>
              </View>
              <HoldButton label="finish" icon="flag" color={colors.status.error} onHold={() => setSaving(true)} />
            </>
          ) : (
            <View style={styles.controlWrap}>
              <Pressable onPress={pause} haptic="none" style={[styles.control, { backgroundColor: colors.status.warning }]} accessibilityLabel="Pause">
                <Ionicons name="pause" size={34} color="#fff" />
              </Pressable>
              <Text style={styles.controlLabel}>Pause {activityNoun(run.activityType).toLowerCase()}</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

function Metric({ value, label, big }: { value: string; label: string; big?: boolean }) {
  return (
    <View style={styles.metric}>
      <Text style={big ? styles.metricBig : styles.metricValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  ride: { flexDirection: 'row', gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: 'rgba(245,158,11,0.14)', marginBottom: spacing.md },
  rideTitle: { color: colors.text.primary, fontSize: fontSize.md, fontWeight: fontWeight.bold },
  rideText: { color: colors.text.secondary, fontSize: fontSize.sm, marginTop: 2 },
  rideBtn: { alignSelf: 'flex-start', marginTop: spacing.md, paddingHorizontal: spacing.lg, height: 44, borderRadius: radius.full, backgroundColor: colors.bg.elevated, justifyContent: 'center' },
  rideBtnText: { color: colors.text.primary, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  root: { flex: 1, backgroundColor: colors.bg.primary },
  map: { flex: 1, backgroundColor: '#16181D' },
  noMap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  noMapText: { color: colors.text.secondary, fontSize: fontSize.sm },
  topBar: { position: 'absolute', left: spacing.lg, right: spacing.lg, flexDirection: 'row', justifyContent: 'space-between' },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(9,9,11,0.82)',
    paddingHorizontal: spacing.md, paddingVertical: 7, borderRadius: radius.full,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  pillText: { color: colors.text.primary, fontSize: fontSize.xs, fontWeight: fontWeight.semibold, fontVariant: ['tabular-nums'] },
  panel: {
    backgroundColor: colors.bg.primary, borderTopLeftRadius: 24, borderTopRightRadius: 24, marginTop: -24,
    paddingHorizontal: spacing.xl, paddingTop: spacing.lg, borderTopWidth: 1, borderColor: colors.border.subtle,
  },
  time: { fontSize: 60, lineHeight: 68, fontWeight: fontWeight.black, color: colors.text.primary, textAlign: 'center', fontVariant: ['tabular-nums'], letterSpacing: -1 },
  row: { flexDirection: 'row', marginTop: spacing.md },
  minor: { borderTopWidth: 1, borderColor: colors.border.subtle, paddingTop: spacing.md },
  metric: { flex: 1, alignItems: 'center' },
  metricBig: { fontSize: 36, fontWeight: fontWeight.bold, color: colors.text.primary, fontVariant: ['tabular-nums'] },
  metricValue: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.text.primary, fontVariant: ['tabular-nums'] },
  metricLabel: { fontSize: fontSize.xs, color: colors.text.secondary, marginTop: 2 },
  kmRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.lg },
  kmText: { fontSize: fontSize.xs, color: colors.text.secondary, fontWeight: fontWeight.semibold, fontVariant: ['tabular-nums'] },
  interval: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.bg.elevated, marginTop: spacing.md },
  intervalFast: { backgroundColor: '#1E3A8A' },
  intervalLabel: { color: '#fff', fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  intervalNext: { color: '#D4D4D8', fontSize: fontSize.sm },
  intervalTime: { color: '#fff', fontSize: 34, fontWeight: fontWeight.black, fontVariant: ['tabular-nums'] },
  paceHint: { textAlign: 'center', marginTop: spacing.md, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  controls: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xxl, marginTop: spacing.xl },
  controlWrap: { alignItems: 'center', width: 120 },
  control: { width: 84, height: 84, margin: 4, borderRadius: 42, alignItems: 'center', justifyContent: 'center' },
  controlLabel: { marginTop: spacing.sm, fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.text.secondary },
});
