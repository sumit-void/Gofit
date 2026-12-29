import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleProp, StyleSheet, Text, TextStyle, useWindowDimensions, View, ViewStyle } from 'react-native';
import { colors } from '../../lib/theme';

let reduceMotion = false;
AccessibilityInfo.isReduceMotionEnabled().then((v) => { reduceMotion = v; }).catch(() => {});
AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => { reduceMotion = v; });

/** Fades and lifts its children in; `index` staggers siblings. */
export function Appear({ index = 0, style, children }: { index?: number; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const v = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1, duration: 380, delay: Math.min(index, 8) * 55, easing: Easing.out(Easing.cubic), useNativeDriver: true,
    }).start();
  }, []);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

export function CountUp({ value, format = (n) => String(Math.round(n)), style }: {
  value: number; format?: (n: number) => string; style?: StyleProp<TextStyle>;
}) {
  const [shown, setShown] = useState(reduceMotion ? value : 0);
  const from = useRef(shown);
  useEffect(() => {
    if (reduceMotion || from.current === value) { from.current = value; setShown(value); return; }
    const start = Date.now();
    const origin = from.current;
    let frame = 0;
    const step = () => {
      const p = Math.min(1, (Date.now() - start) / 600);
      const n = origin + (value - origin) * (1 - (1 - p) ** 3);
      from.current = n;
      setShown(n);
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <Text style={[{ fontVariant: ['tabular-nums'] }, style]}>{format(shown)}</Text>;
}

export function Bar({ progress, color, height = 8 }: { progress: number; color: string; height?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  const target = Math.min(1, Math.max(0, progress || 0));
  useEffect(() => {
    Animated.spring(v, { toValue: target, useNativeDriver: false, speed: 6, bounciness: 4 }).start();
  }, [target]);
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: colors.bg.elevated, overflow: 'hidden' }}>
      <Animated.View style={{
        height, borderRadius: height / 2, backgroundColor: color,
        width: v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'], extrapolate: 'clamp' }),
      }} />
    </View>
  );
}

const CONFETTI = [colors.accent.green, colors.brand.blue, colors.status.warning, '#F472B6', '#FAFAFA'];

export function Confetti() {
  const { width, height } = useWindowDimensions();
  const fall = useRef(new Animated.Value(0)).current;
  const pieces = useMemo(() => Array.from({ length: 46 }, (_, i) => ({
    x: Math.random() * width, drift: (Math.random() - 0.5) * 160, delay: Math.random() * 0.25,
    size: 6 + Math.random() * 6, spin: `${360 + Math.random() * 720}deg`, color: CONFETTI[i % CONFETTI.length],
  })), []);
  useEffect(() => {
    if (!reduceMotion) Animated.timing(fall, { toValue: 1, duration: 2600, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, []);
  if (reduceMotion) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {pieces.map((p, i) => {
        const range = [p.delay, 1];
        return (
          <Animated.View key={i} style={{
            position: 'absolute', left: p.x, top: -20, width: p.size, height: p.size * 1.6, borderRadius: 2, backgroundColor: p.color,
            opacity: fall.interpolate({ inputRange: [0, 0.75, 1], outputRange: [1, 1, 0] }),
            transform: [
              { translateY: fall.interpolate({ inputRange: range, outputRange: [0, height * 0.9], extrapolate: 'clamp' }) },
              { translateX: fall.interpolate({ inputRange: range, outputRange: [0, p.drift], extrapolate: 'clamp' }) },
              { rotate: fall.interpolate({ inputRange: range, outputRange: ['0deg', p.spin], extrapolate: 'clamp' }) },
            ],
          }} />
        );
      })}
    </View>
  );
}
