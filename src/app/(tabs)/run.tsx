import React, { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../lib/store';
import { Card, StatCard } from '../../components/ui';
import { formatDuration, formatPace } from '../../lib/calculators';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';

export default function RunScreen() {
  const activeRun = useStore((s) => s.activeRun);
  const runs = useStore((s) => s.runs);
  const startRun = useStore((s) => s.startRun);
  const updateRunPosition = useStore((s) => s.updateRunPosition);
  const pauseRun = useStore((s) => s.pauseRun);
  const resumeRun = useStore((s) => s.resumeRun);
  const completeRun = useStore((s) => s.completeRun);

  const [elapsed, setElapsed] = useState(0);
  const locationRef = useRef<any>(null);

  useEffect(() => {
    if (!activeRun || activeRun.status !== 'active') return;
    const timer = setInterval(() => {
      setElapsed(Math.floor((Date.now() - new Date(activeRun.startTime).getTime()) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [activeRun?.status, activeRun?.startTime]);

  useEffect(() => {
    if (!activeRun || activeRun.status !== 'active') return;
    let watchId: any;

    const startTracking = async () => {
      if (Platform.OS === 'web') {
        if ('geolocation' in navigator) {
          watchId = navigator.geolocation.watchPosition(
            (pos) => updateRunPosition(pos.coords.latitude, pos.coords.longitude),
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
            (loc: any) => updateRunPosition(loc.coords.latitude, loc.coords.longitude)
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
  }, [activeRun?.status]);

  if (activeRun) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={[colors.brand.blue + '30', colors.bg.primary]}
          style={styles.activeContainer}
        >
          <View style={styles.activeHeader}>
            <Text style={styles.activeLabel}>
              {activeRun.status === 'paused' ? 'PAUSED' : 'RUNNING'}
            </Text>
            <View style={[styles.statusDot, activeRun.status === 'active' && styles.statusDotActive]} />
          </View>

          <Text style={styles.bigTime}>{formatDuration(elapsed)}</Text>

          <View style={styles.activeStats}>
            <ActiveStat label="Distance" value={`${activeRun.distance.toFixed(2)}`} unit="km" />
            <ActiveStat label="Pace" value={formatPace(activeRun.avgPace)} unit="/km" />
            <ActiveStat label="Calories" value={`${activeRun.calories}`} unit="kcal" />
          </View>

          <View style={styles.activeStats}>
            <ActiveStat label="Speed" value={`${activeRun.avgSpeed.toFixed(1)}`} unit="km/h" />
            <ActiveStat label="Points" value={`${activeRun.route.length}`} unit="GPS" />
          </View>

          <View style={styles.controlRow}>
            {activeRun.status === 'active' ? (
              <>
                <Pressable onPress={pauseRun} style={styles.controlBtn}>
                  <Ionicons name="pause" size={32} color={colors.status.warning} />
                </Pressable>
                <Pressable onPress={completeRun} style={[styles.controlBtn, styles.stopBtn]}>
                  <Ionicons name="stop" size={32} color="#fff" />
                </Pressable>
              </>
            ) : (
              <>
                <Pressable onPress={resumeRun} style={[styles.controlBtn, styles.resumeBtn]}>
                  <Ionicons name="play" size={32} color="#fff" />
                </Pressable>
                <Pressable onPress={completeRun} style={[styles.controlBtn, styles.stopBtn]}>
                  <Ionicons name="stop" size={32} color="#fff" />
                </Pressable>
              </>
            )}
          </View>
        </LinearGradient>
      </View>
    );
  }

  const totalDistance = runs.reduce((s, r) => s + r.distance, 0);
  const totalRuns = runs.length;
  const bestPace = runs.length > 0 ? Math.min(...runs.filter((r) => r.avgPace > 0).map((r) => r.avgPace)) : 0;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.screenTitle}>Run</Text>

      {/* Start Run */}
      <Pressable onPress={startRun} style={({ pressed }) => [pressed && { opacity: 0.9 }]}>
        <LinearGradient
          colors={[colors.brand.blue, colors.brand.blueDark]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.startRun}
        >
          <View style={styles.startRunContent}>
            <Ionicons name="play-circle" size={48} color="#fff" />
            <View style={{ marginLeft: spacing.lg }}>
              <Text style={styles.startRunTitle}>Start Running</Text>
              <Text style={styles.startRunSub}>GPS tracking with pace & distance</Text>
            </View>
          </View>
        </LinearGradient>
      </Pressable>

      {/* Summary Stats */}
      <View style={styles.statsRow}>
        <StatCard
          title="Total Distance"
          value={`${totalDistance.toFixed(1)}`}
          subtitle="km"
          icon="map"
          color={colors.brand.blue}
        />
        <View style={{ width: spacing.md }} />
        <StatCard
          title="Total Runs"
          value={totalRuns.toString()}
          subtitle="sessions"
          icon="footsteps"
          color={colors.accent.green}
        />
      </View>

      {bestPace > 0 && (
        <Card style={styles.bestCard}>
          <View style={styles.bestRow}>
            <Ionicons name="trophy" size={24} color={colors.status.warning} />
            <View style={{ marginLeft: spacing.md }}>
              <Text style={styles.bestLabel}>Best Pace</Text>
              <Text style={styles.bestValue}>{formatPace(bestPace)} /km</Text>
            </View>
          </View>
        </Card>
      )}

      {/* History */}
      {runs.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Run History</Text>
          {runs.map((r) => (
            <Card key={r.id} style={styles.runCard}>
              <View style={styles.runRow}>
                <View style={styles.runIcon}>
                  <Ionicons name="footsteps" size={20} color={colors.brand.blue} />
                </View>
                <View style={styles.runInfo}>
                  <Text style={styles.runDate}>{r.date}</Text>
                  <Text style={styles.runMeta}>
                    {r.distance.toFixed(2)} km &middot; {formatDuration(r.duration)} &middot; {formatPace(r.avgPace)} /km
                  </Text>
                </View>
                <Text style={styles.runCal}>{r.calories} kcal</Text>
              </View>
            </Card>
          ))}
        </>
      )}
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

function ActiveStat({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <View style={styles.activeStat}>
      <Text style={styles.activeStatLabel}>{label}</Text>
      <Text style={styles.activeStatValue}>{value}</Text>
      <Text style={styles.activeStatUnit}>{unit}</Text>
    </View>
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
  startRun: {
    borderRadius: radius.lg,
    padding: spacing.xxl,
    marginBottom: spacing.xxl,
  },
  startRunContent: { flexDirection: 'row', alignItems: 'center' },
  startRunTitle: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: '#fff' },
  startRunSub: { fontSize: fontSize.sm, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  statsRow: { flexDirection: 'row', marginBottom: spacing.lg },
  bestCard: { marginBottom: spacing.xxl },
  bestRow: { flexDirection: 'row', alignItems: 'center' },
  bestLabel: { fontSize: fontSize.sm, color: colors.text.muted },
  bestValue: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.status.warning },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  runCard: { marginBottom: spacing.sm },
  runRow: { flexDirection: 'row', alignItems: 'center' },
  runIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.brand.blueBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  runInfo: { flex: 1 },
  runDate: { fontSize: fontSize.md, fontWeight: fontWeight.medium, color: colors.text.primary },
  runMeta: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  runCal: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.accent.green },

  // Active Run
  activeContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xxl,
  },
  activeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  activeLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.text.muted,
    letterSpacing: 2,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.text.muted,
  },
  statusDotActive: { backgroundColor: colors.accent.green },
  bigTime: {
    fontSize: 64,
    fontWeight: fontWeight.black,
    color: colors.text.primary,
    marginBottom: spacing.xxxl,
    letterSpacing: -2,
  },
  activeStats: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-around',
    marginBottom: spacing.xxl,
  },
  activeStat: { alignItems: 'center' },
  activeStatLabel: { fontSize: fontSize.xs, color: colors.text.muted, marginBottom: 4 },
  activeStatValue: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, color: colors.text.primary },
  activeStatUnit: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  controlRow: {
    flexDirection: 'row',
    gap: spacing.xxl,
    marginTop: spacing.xxxl,
  },
  controlBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.bg.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.border.default,
  },
  stopBtn: { backgroundColor: colors.status.error, borderColor: colors.status.error },
  resumeBtn: { backgroundColor: colors.accent.green, borderColor: colors.accent.green },
});
