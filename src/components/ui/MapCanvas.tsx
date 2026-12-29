import React, { useMemo } from 'react';
import { Image, Platform, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Svg, { Circle, G, Polyline, Text as SvgText } from 'react-native-svg';
import { colors } from '../../lib/theme';
import { RoutePoint } from '../../lib/types';
import { useStore } from '../../lib/store';

export const TILE = 256;
export const MIN_ZOOM = 2;
export const MAX_ZOOM = 18.5;

/** Map centre in 0..1 web-mercator coordinates, plus a fractional zoom. */
export interface Camera { x: number; y: number; zoom: number }

export const project = (lat: number, lng: number) => {
  const sin = Math.min(0.9999, Math.max(-0.9999, Math.sin((lat * Math.PI) / 180)));
  return { x: (lng + 180) / 360, y: 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI) };
};

export function fitCamera(route: RoutePoint[], width: number, height: number, padding: number): Camera {
  let minX = 1, maxX = 0, minY = 1, maxY = 0;
  for (const r of route) {
    const p = project(r.latitude, r.longitude);
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  const scale = Math.min(
    Math.max(1, width - padding * 2) / Math.max(maxX - minX, 1e-9),
    Math.max(1, height - padding * 2) / Math.max(maxY - minY, 1e-9),
  );
  return { x: (minX + maxX) / 2, y: (minY + maxY) / 2, zoom: Math.min(17, Math.max(MIN_ZOOM, Math.log2(scale / TILE))) };
}

const tileUrl = (z: number, x: number, y: number) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;

// OpenStreetMap refuses anonymous clients; browsers send their own and don't allow this header.
const TILE_HEADERS = Platform.OS === 'web' ? undefined : { 'User-Agent': 'FitnessApp/1.1 (Android)' };

// Turns the light street map into a night map. Android below 12 can't apply it and shows the light map.
const NIGHT = { filter: [{ invert: 1 }, { hueRotate: '180deg' }, { brightness: 0.85 }, { contrast: 0.9 }, { saturate: 0.6 }] } as ViewStyle;

const PACE_COLORS = ['#EF4444', '#F97316', '#EAB308', '#84CC16', '#22C55E'];

interface Line { from: number; to: number; color: string }

function buildLines(route: RoutePoint[], color: string, byPace: boolean): Line[] {
  const lines: Line[] = [];
  let from = 0;
  for (let i = 1; i <= route.length; i++) {
    if (i === route.length || route[i].gap) { if (i - from > 1) lines.push({ from, to: i - 1, color }); from = i; }
  }
  if (!byPace) return lines;

  const chunks: (Line & { speed: number })[] = [];
  for (const l of lines) {
    let a = l.from;
    for (let i = l.from + 1; i <= l.to; i++) {
      const km = (route[i].d ?? 0) - (route[a].d ?? 0);
      if (km >= 0.05 || i === l.to) {
        chunks.push({ from: a, to: i, color, speed: km / Math.max(1, (route[i].t ?? 0) - (route[a].t ?? 0)) });
        a = i;
      }
    }
  }
  const sorted = chunks.map((c) => c.speed).sort((a, b) => a - b);
  return chunks.map((c) => {
    const rank = sorted.length > 1 ? sorted.indexOf(c.speed) / (sorted.length - 1) : 1;
    return { ...c, color: PACE_COLORS[Math.min(4, Math.floor(rank * 5))] };
  });
}

export function MapCanvas({
  route, camera, width, height, strokeColor = colors.brand.blue, strokeWidth = 4, live = false, byPace = false, kmMarkers = false,
}: {
  route: RoutePoint[]; camera: Camera; width: number; height: number; strokeColor?: string; strokeWidth?: number;
  /** Shows the latest point as a "you are here" dot instead of start and finish dots. */
  live?: boolean; byPace?: boolean; kmMarkers?: boolean;
}) {
  const mapTiles = useStore((s) => s.runSettings.mapTiles);
  const pts = useMemo(() => route.map((r) => project(r.latitude, r.longitude)), [route]);
  const lines = useMemo(() => buildLines(route, strokeColor, byPace), [route, strokeColor, byPace]);
  const markers = useMemo(() => {
    const out: { km: number; index: number }[] = [];
    if (kmMarkers) route.forEach((p, index) => { while ((p.d ?? 0) >= out.length + 1) out.push({ km: out.length + 1, index }); });
    const every = Math.ceil(out.length / 12);
    return out.filter((m) => m.km % Math.max(1, every) === 0);
  }, [route, kmMarkers]);

  const world = TILE * 2 ** camera.zoom;
  const originX = camera.x * world - width / 2;
  const originY = camera.y * world - height / 2;
  const at = (i: number) => ({ x: pts[i].x * world - originX, y: pts[i].y * world - originY });

  const z = Math.max(0, Math.min(19, Math.ceil(camera.zoom)));
  const n = 2 ** z;
  const size = world / n;
  const tiles: { key: string; uri: string; left: number; top: number }[] = [];
  if (mapTiles) {
    for (let x = Math.floor(originX / size); x * size < originX + width; x++) {
      for (let y = Math.max(0, Math.floor(originY / size)); y < n && y * size < originY + height; y++) {
        tiles.push({ key: `${z}/${x}/${y}`, uri: tileUrl(z, ((x % n) + n) % n, y), left: x * size - originX, top: y * size - originY });
      }
    }
  }

  const path = (l: Line) => {
    const out: string[] = [];
    for (let i = l.from; i <= l.to; i++) { const p = at(i); out.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`); }
    return out.join(' ');
  };
  const drawn = lines.map((l) => ({ ...l, points: path(l) }));
  const first = pts.length ? at(0) : null;
  const last = pts.length ? at(pts.length - 1) : null;

  return (
    <View style={[styles.container, { width, height }]} pointerEvents="none">
      <View style={[StyleSheet.absoluteFill, NIGHT]}>
        {tiles.map((t) => (
          <Image
            key={t.key} source={{ uri: t.uri, headers: TILE_HEADERS }} fadeDuration={150}
            style={{ position: 'absolute', left: t.left, top: t.top, width: size + 0.5, height: size + 0.5 }}
          />
        ))}
      </View>
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        {drawn.map((l, i) => <Polyline key={`b${i}`} points={l.points} fill="none" stroke="rgba(0,0,0,0.6)" strokeWidth={strokeWidth + 3} strokeLinecap="round" strokeLinejoin="round" />)}
        {drawn.map((l, i) => <Polyline key={i} points={l.points} fill="none" stroke={l.color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />)}
        {markers.map((m) => {
          const p = at(m.index);
          return (
            <G key={m.km}>
              <Circle cx={p.x} cy={p.y} r={9} fill="#fff" stroke="#09090B" strokeWidth={1.5} />
              <SvgText x={p.x} y={p.y + 3.5} fontSize={10} fontWeight="700" fill="#09090B" textAnchor="middle">{m.km}</SvgText>
            </G>
          );
        })}
        {first && !live && <Circle cx={first.x} cy={first.y} r={strokeWidth + 1} fill={colors.accent.green} stroke="#fff" strokeWidth={1.5} />}
        {last && live && <Circle cx={last.x} cy={last.y} r={20} fill={strokeColor} opacity={0.22} />}
        {last && (
          <Circle
            cx={last.x} cy={last.y} r={live ? 8 : strokeWidth + 1} fill={live ? strokeColor : colors.status.error}
            stroke="#fff" strokeWidth={live ? 3 : 1.5}
          />
        )}
      </Svg>
      {mapTiles && <Text style={styles.credit}>© OpenStreetMap contributors</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { overflow: 'hidden', backgroundColor: '#16181D' },
  credit: { position: 'absolute', right: 6, bottom: 4, fontSize: 9, color: 'rgba(255,255,255,0.8)', backgroundColor: 'rgba(9,9,11,0.55)', paddingHorizontal: 4 },
});
