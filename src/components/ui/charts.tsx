import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { colors, fontSize } from '../../lib/theme';

export function LineChart({ points, width, height = 170, color, unit }: {
  points: { label: string; value: number }[]; width: number; height?: number; color: string; unit: string;
}) {
  if (points.length < 2) return <Text style={styles.empty}>Log this once more to see a line here.</Text>;
  const pad = { l: 38, r: 14, t: 14, b: 24 };
  const values = points.map((p) => p.value);
  const spread = Math.max(...values) - Math.min(...values) || Math.max(1, values[0] * 0.05);
  const lo = Math.min(...values) - spread * 0.15;
  const hi = Math.max(...values) + spread * 0.15;
  const x = (i: number) => pad.l + (i / (points.length - 1)) * (width - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - (v - lo) / (hi - lo)) * (height - pad.t - pad.b);
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  const last = points.length - 1;
  const fill = `area${color.replace('#', '')}`;
  return (
    <View accessible accessibilityLabel={`Chart from ${points[0].value} to ${points[last].value} ${unit}`}>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity={0.28} /><Stop offset="1" stopColor={color} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        {[hi, (hi + lo) / 2, lo].map((v) => (
          <React.Fragment key={v}>
            <Line x1={pad.l} x2={width - pad.r} y1={y(v)} y2={y(v)} stroke={colors.border.subtle} strokeWidth={1} />
            <SvgText x={pad.l - 6} y={y(v) + 4} fontSize={10} fill={colors.text.muted} textAnchor="end">{v.toFixed(spread < 5 ? 1 : 0)}</SvgText>
          </React.Fragment>
        ))}
        <Path d={`${line} L${x(last)},${height - pad.b} L${x(0)},${height - pad.b} Z`} fill={`url(#${fill})`} />
        <Path d={line} stroke={color} strokeWidth={2.5} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        <Circle cx={x(last)} cy={y(points[last].value)} r={5} fill={color} stroke={colors.bg.card} strokeWidth={2} />
        <SvgText x={pad.l} y={height - 6} fontSize={10} fill={colors.text.muted}>{points[0].label}</SvgText>
        <SvgText x={width - pad.r} y={height - 6} fontSize={10} fill={colors.text.muted} textAnchor="end">{points[last].label}</SvgText>
      </Svg>
    </View>
  );
}

export function BarChart({ bars, width, height = 150, color, goal, summary }: {
  bars: { label: string; value: number }[]; width: number; height?: number; color: string; goal?: number; summary: string;
}) {
  const base = height - 20;
  const max = Math.max(goal ?? 0, ...bars.map((b) => b.value), 1) * 1.08;
  const slot = width / bars.length;
  const w = Math.min(28, slot * 0.66);
  return (
    <View accessible accessibilityLabel={summary}>
      <Svg width={width} height={height}>
        {bars.map((b, i) => {
          const h = b.value > 0 ? Math.max(3, (b.value / max) * base) : 0;
          return (
            <React.Fragment key={i}>
              <Rect x={i * slot + (slot - w) / 2} y={base - 3} width={w} height={3} rx={1.5} fill={colors.bg.elevated} />
              {h > 0 && <Rect x={i * slot + (slot - w) / 2} y={base - h} width={w} height={h} rx={Math.min(5, w / 2)} fill={color} opacity={goal && b.value < goal ? 0.55 : 1} />}
              {!!b.label && <SvgText x={i === 0 && slot < 20 ? 0 : i * slot + slot / 2} y={height - 5} fontSize={10} fill={colors.text.muted} textAnchor={i === 0 && slot < 20 ? 'start' : 'middle'}>{b.label}</SvgText>}
            </React.Fragment>
          );
        })}
        {goal && <Line x1={0} x2={width} y1={base - (goal / max) * base} y2={base - (goal / max) * base} stroke={colors.text.muted} strokeDasharray="4 5" strokeWidth={1} />}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { color: colors.text.secondary, fontSize: fontSize.sm, paddingVertical: 12 },
});
