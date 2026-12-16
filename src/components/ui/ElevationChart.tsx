import React from 'react';
import Svg, { Path, Defs, LinearGradient as SvgGrad, Stop, Text as SvgText, Line } from 'react-native-svg';
import { RoutePoint } from '../../lib/types';
import { colors } from '../../lib/theme';

interface Props {
  route: RoutePoint[];
  width: number;
  height: number;
}

export function ElevationChart({ route, width, height }: Props) {
  const pointsWithAlt = route.filter((p) => p.altitude !== undefined);
  if (pointsWithAlt.length < 3) return null;

  const padding = { top: 16, bottom: 24, left: 8, right: 8 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  const altitudes = pointsWithAlt.map((p) => p.altitude!);
  const minAlt = Math.min(...altitudes);
  const maxAlt = Math.max(...altitudes);
  const range = maxAlt - minAlt || 1;

  // Calculate cumulative distance for x-axis
  let cumDist = 0;
  const distances: number[] = [0];
  for (let i = 1; i < pointsWithAlt.length; i++) {
    const prev = pointsWithAlt[i - 1];
    const curr = pointsWithAlt[i];
    const dLat = ((curr.latitude - prev.latitude) * Math.PI) / 180;
    const dLon = ((curr.longitude - prev.longitude) * Math.PI) / 180;
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos((prev.latitude * Math.PI) / 180) * Math.cos((curr.latitude * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
    cumDist += 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    distances.push(cumDist);
  }
  const totalDist = cumDist || 1;

  // Sample points to avoid overcrowding
  const step = Math.max(1, Math.floor(pointsWithAlt.length / 80));
  const sampled = pointsWithAlt.filter((_, i) => i % step === 0 || i === pointsWithAlt.length - 1);
  const sampledDist = distances.filter((_, i) => i % step === 0 || i === distances.length - 1);

  const pathPoints = sampled.map((p, i) => {
    const x = padding.left + (sampledDist[i] / totalDist) * chartW;
    const y = padding.top + chartH - ((p.altitude! - minAlt) / range) * chartH;
    return { x, y };
  });

  const lineD = pathPoints.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
  const areaD = `${lineD} L${pathPoints[pathPoints.length - 1].x},${padding.top + chartH} L${pathPoints[0].x},${padding.top + chartH} Z`;

  return (
    <Svg width={width} height={height}>
      <Defs>
        <SvgGrad id="elevGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.accent.green} stopOpacity="0.4" />
          <Stop offset="1" stopColor={colors.accent.green} stopOpacity="0.05" />
        </SvgGrad>
      </Defs>
      <Path d={areaD} fill="url(#elevGrad)" />
      <Path d={lineD} fill="none" stroke={colors.accent.green} strokeWidth={2} />
      {/* Min/Max labels */}
      <SvgText x={padding.left + 2} y={padding.top - 4} fontSize={9} fill={colors.text.muted}>
        {Math.round(maxAlt)}m
      </SvgText>
      <SvgText x={padding.left + 2} y={padding.top + chartH + 14} fontSize={9} fill={colors.text.muted}>
        {Math.round(minAlt)}m
      </SvgText>
      {/* Baseline */}
      <Line
        x1={padding.left} y1={padding.top + chartH}
        x2={width - padding.right} y2={padding.top + chartH}
        stroke={colors.border.subtle} strokeWidth={0.5}
      />
    </Svg>
  );
}
