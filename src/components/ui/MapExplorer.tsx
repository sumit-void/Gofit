import React, { useEffect, useRef, useState } from 'react';
import { Modal, PanResponder, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera, fitCamera, MapCanvas, MAX_ZOOM, MIN_ZOOM, project, TILE } from './MapCanvas';
import { Pressable } from './Pressable';
import { RoutePoint } from '../../lib/types';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';

export function MapExplorer({ route, live = false, onClose }: { route: RoutePoint[]; live?: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const last = route[route.length - 1];
  const home = (): Camera => (live && last
    ? { ...project(last.latitude, last.longitude), zoom: 16.2 }
    : fitCamera(route, width, height - 200, 48));
  const [camera, setCamera] = useState<Camera>(home);
  const [following, setFollowing] = useState(true);
  const [byPace, setByPace] = useState(false);
  const cam = useRef(camera);
  cam.current = camera;

  useEffect(() => { if (live && following) setCamera({ ...home(), zoom: cam.current.zoom }); }, [route.length]);

  const move = (next: Camera) => {
    const c = { x: ((next.x % 1) + 1) % 1, y: Math.min(1, Math.max(0, next.y)), zoom: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next.zoom)) };
    cam.current = c;
    setCamera(c);
  };
  const zoomBy = (d: number) => move({ ...cam.current, zoom: cam.current.zoom + d });

  const touch = useRef<{ x: number; y: number; spread: number; count: number } | null>(null);
  const lastTap = useRef(0);
  const responder = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { touch.current = null; },
    onPanResponderMove: (e) => {
      const t = e.nativeEvent.touches;
      if (!t.length) return;
      const x = t.length > 1 ? (t[0].pageX + t[1].pageX) / 2 : t[0].pageX;
      const y = t.length > 1 ? (t[0].pageY + t[1].pageY) / 2 : t[0].pageY;
      const spread = t.length > 1 ? Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY) : 0;
      const prev = touch.current;
      touch.current = { x, y, spread, count: t.length };
      if (!prev || prev.count !== t.length) return;
      setFollowing(false);
      const c = cam.current;
      const world = TILE * 2 ** c.zoom;
      const zoom = spread && prev.spread ? c.zoom + Math.log2(spread / prev.spread) : c.zoom;
      move({ x: c.x - (x - prev.x) / world, y: c.y - (y - prev.y) / world, zoom });
    },
    onPanResponderRelease: (_, g) => {
      if (Math.abs(g.dx) + Math.abs(g.dy) > 8) return;
      if (Date.now() - lastTap.current < 300) zoomBy(1);
      lastTap.current = Date.now();
    },
  })).current;

  const hasPace = !live && route.length > 3 && last?.t !== undefined;

  return (
    <Modal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={styles.root}>
        <View {...responder.panHandlers} style={StyleSheet.absoluteFill}>
          <MapCanvas route={route} camera={camera} width={width} height={height} strokeWidth={5} live={live} byPace={byPace} kmMarkers />
        </View>
        <Pressable onPress={onClose} style={[styles.round, { position: 'absolute', left: spacing.lg, top: insets.top + spacing.md }]} accessibilityLabel="Close map">
          <Ionicons name="close" size={22} color="#fff" />
        </Pressable>
        <View style={[styles.tools, { bottom: insets.bottom + 90 }]}>
          <Pressable haptic="select" onPress={() => zoomBy(1)} style={styles.round} accessibilityLabel="Zoom in"><Ionicons name="add" size={22} color="#fff" /></Pressable>
          <Pressable haptic="select" onPress={() => zoomBy(-1)} style={styles.round} accessibilityLabel="Zoom out"><Ionicons name="remove" size={22} color="#fff" /></Pressable>
          <Pressable onPress={() => { setFollowing(true); move(home()); }} style={styles.round} accessibilityLabel="Recentre">
            <Ionicons name={live ? 'locate' : 'scan-outline'} size={20} color={following ? colors.brand.blueLight : '#fff'} />
          </Pressable>
        </View>
        {hasPace && (
          <View style={[styles.legend, { bottom: insets.bottom + spacing.xl }]}>
            <Pressable haptic="select" onPress={() => setByPace(!byPace)} style={[styles.paceBtn, byPace && styles.paceOn]}>
              <Ionicons name="speedometer" size={16} color="#fff" />
              <Text style={styles.paceText}>{byPace ? 'Slow' : 'Colour by pace'}</Text>
              {byPace && ['#EF4444', '#F97316', '#EAB308', '#84CC16', '#22C55E'].map((c) => <View key={c} style={[styles.swatch, { backgroundColor: c }]} />)}
              {byPace && <Text style={styles.paceText}>Fast</Text>}
            </Pressable>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#16181D' },
  round: {
    width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(24,24,27,0.92)', borderWidth: 1, borderColor: colors.border.default,
    alignItems: 'center', justifyContent: 'center',
  },
  tools: { position: 'absolute', right: spacing.lg, gap: spacing.md },
  legend: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  paceBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.lg, height: 44, borderRadius: radius.full,
    backgroundColor: 'rgba(24,24,27,0.92)', borderWidth: 1, borderColor: colors.border.default,
  },
  paceOn: { borderColor: colors.accent.green },
  paceText: { color: '#fff', fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  swatch: { width: 16, height: 6, borderRadius: 3 },
});
