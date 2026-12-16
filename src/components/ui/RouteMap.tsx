import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Polyline, Circle } from 'react-native-svg';
import { colors } from '../../lib/theme';
import { RoutePoint } from '../../lib/types';

interface RouteMapProps {
  route: RoutePoint[];
  width: number;
  height: number;
  strokeColor?: string;
  strokeWidth?: number;
  showDots?: boolean;
  padding?: number;
}

export function RouteMap({
  route, width, height,
  strokeColor = colors.accent.green,
  strokeWidth = 3,
  showDots = false,
  padding = 20,
}: RouteMapProps) {
  const { points, startPoint, endPoint } = useMemo(() => {
    if (route.length < 2) return { points: '', startPoint: null, endPoint: null };

    const lats = route.map((p) => p.latitude);
    const lngs = route.map((p) => p.longitude);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);

    const latRange = maxLat - minLat || 0.001;
    const lngRange = maxLng - minLng || 0.001;

    const drawW = width - padding * 2;
    const drawH = height - padding * 2;
    const scale = Math.min(drawW / lngRange, drawH / latRange);

    const offsetX = (drawW - lngRange * scale) / 2 + padding;
    const offsetY = (drawH - latRange * scale) / 2 + padding;

    const mapped = route.map((p) => ({
      x: (p.longitude - minLng) * scale + offsetX,
      y: height - ((p.latitude - minLat) * scale + offsetY),
    }));

    const pointsStr = mapped.map((p) => `${p.x},${p.y}`).join(' ');

    return {
      points: pointsStr,
      startPoint: mapped[0],
      endPoint: mapped[mapped.length - 1],
    };
  }, [route, width, height, padding]);

  if (route.length < 2) {
    return (
      <View style={[styles.container, { width, height }]}>
        <View style={styles.empty} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { width, height }]}>
      <Svg width={width} height={height}>
        <Polyline
          points={points}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.9}
        />
        {showDots && startPoint && (
          <Circle cx={startPoint.x} cy={startPoint.y} r={6} fill={colors.accent.green} />
        )}
        {showDots && endPoint && (
          <Circle cx={endPoint.x} cy={endPoint.y} r={6} fill={colors.status.error} />
        )}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    borderRadius: 12,
  },
  empty: {
    flex: 1,
    backgroundColor: colors.bg.elevated,
    borderRadius: 12,
  },
});
