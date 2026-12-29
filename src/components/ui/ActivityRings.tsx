import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function ActivityRings({ rings, size = 132, stroke = 13 }: {
  rings: { progress: number; color: string }[]; size?: number; stroke?: number;
}) {
  return (
    <Svg width={size} height={size}>
      {rings.map((r, i) => (
        <Ring key={r.color} progress={r.progress} color={r.color} size={size} stroke={stroke} radius={size / 2 - stroke / 2 - i * (stroke + 3)} index={i} />
      ))}
    </Svg>
  );
}

function Ring({ progress, color, size, stroke, radius, index }: {
  progress: number; color: string; size: number; stroke: number; radius: number; index: number;
}) {
  const v = useRef(new Animated.Value(0)).current;
  const target = Math.min(1, Math.max(0, progress || 0));
  const length = 2 * Math.PI * radius;
  useEffect(() => {
    Animated.timing(v, { toValue: target, duration: 900, delay: index * 120, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [target]);
  const shared = { cx: size / 2, cy: size / 2, r: radius, strokeWidth: stroke, fill: 'none' };
  return (
    <>
      <Circle {...shared} stroke={color} opacity={0.18} />
      {target > 0 && (
        <AnimatedCircle
          {...shared} stroke={color} strokeLinecap="round" strokeDasharray={length}
          strokeDashoffset={v.interpolate({ inputRange: [0, 1], outputRange: [length, 0] })}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      )}
    </>
  );
}
