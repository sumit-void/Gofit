import React from 'react';
import Svg, { Rect, Text as SvgText, Line } from 'react-native-svg';
import { RunSplit } from '../../lib/types';
import { colors } from '../../lib/theme';

interface Props {
  splits: RunSplit[];
  width: number;
  height: number;
}

export function PaceChart({ splits, width, height }: Props) {
  if (splits.length === 0) return null;

  const padding = { top: 16, bottom: 24, left: 32, right: 8 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  const paces = splits.map((s) => s.pace);
  const minPace = Math.min(...paces);
  const maxPace = Math.max(...paces);
  const range = maxPace - minPace || 1;
  const paceFloor = Math.max(0, minPace - range * 0.1);
  const paceCeil = maxPace + range * 0.1;
  const fullRange = paceCeil - paceFloor;

  const barWidth = Math.max(8, Math.min(40, (chartW - splits.length * 2) / splits.length));
  const gap = 2;

  const formatPaceLabel = (pace: number) => {
    const mins = Math.floor(pace);
    const secs = Math.round((pace - mins) * 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Svg width={width} height={height}>
      {/* Grid lines */}
      {[0, 0.5, 1].map((pct) => {
        const y = padding.top + pct * chartH;
        const paceVal = paceFloor + pct * fullRange;
        return (
          <React.Fragment key={pct}>
            <Line
              x1={padding.left} y1={y}
              x2={width - padding.right} y2={y}
              stroke={colors.border.subtle} strokeWidth={0.5} strokeDasharray="4,4"
            />
            <SvgText
              x={padding.left - 4} y={y + 3}
              fontSize={8} fill={colors.text.muted} textAnchor="end"
            >
              {formatPaceLabel(paceVal)}
            </SvgText>
          </React.Fragment>
        );
      })}

      {/* Bars */}
      {splits.map((split, i) => {
        const pct = (split.pace - paceFloor) / fullRange;
        const barH = pct * chartH;
        const x = padding.left + i * (barWidth + gap);
        const y = padding.top + chartH - barH;

        // Color based on pace relative to best
        const normalizedPace = (split.pace - minPace) / range;
        const barColor = normalizedPace < 0.3 ? colors.accent.green
          : normalizedPace < 0.6 ? colors.status.warning
          : colors.status.error;

        return (
          <React.Fragment key={i}>
            <Rect
              x={x} y={y}
              width={barWidth} height={barH}
              rx={3} fill={barColor} opacity={0.8}
            />
            <SvgText
              x={x + barWidth / 2} y={padding.top + chartH + 14}
              fontSize={8} fill={colors.text.muted} textAnchor="middle"
            >
              {split.km}
            </SvgText>
          </React.Fragment>
        );
      })}
    </Svg>
  );
}
