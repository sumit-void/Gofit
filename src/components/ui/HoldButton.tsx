import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Ionicons from '@expo/vector-icons/Ionicons';
import { haptics } from '../../lib/haptics';
import { colors, fontSize, fontWeight, spacing } from '../../lib/theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const HOLD_MS = 900;
const SIZE = 92;
const RADIUS = 42;
const LENGTH = 2 * Math.PI * RADIUS;

export function HoldButton({ label, icon, color, onHold }: {
  label: string; icon: keyof typeof Ionicons.glyphMap; color: string; onHold: () => void;
}) {
  const progress = useRef(new Animated.Value(0)).current;
  const ticks = useRef<ReturnType<typeof setInterval> | null>(null);
  const [hint, setHint] = useState(false);

  const stopTicks = () => { if (ticks.current) clearInterval(ticks.current); ticks.current = null; };
  useEffect(() => stopTicks, []);

  const begin = () => {
    haptics.medium();
    ticks.current = setInterval(haptics.select, 150);
    Animated.timing(progress, { toValue: 1, duration: HOLD_MS, easing: Easing.linear, useNativeDriver: false })
      .start(({ finished }) => {
        if (!finished) return;
        stopTicks();
        haptics.success();
        progress.setValue(0);
        onHold();
      });
  };

  const release = () => {
    if (!ticks.current) return;
    stopTicks();
    setHint(true);
    Animated.timing(progress, { toValue: 0, duration: 150, useNativeDriver: false }).start();
  };

  return (
    <View style={styles.wrap}>
      <Pressable
        onPressIn={begin} onPressOut={release} style={styles.button}
        accessibilityRole="button" accessibilityLabel={`Hold to ${label}`}
        accessibilityActions={[{ name: 'activate' }]} onAccessibilityAction={onHold}
      >
        <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill}>
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} stroke={colors.bg.elevated} strokeWidth={5} fill="none" />
          <AnimatedCircle
            cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} stroke={color} strokeWidth={5} fill="none" strokeLinecap="round"
            strokeDasharray={LENGTH} transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
            strokeDashoffset={progress.interpolate({ inputRange: [0, 1], outputRange: [LENGTH, 0] })}
          />
        </Svg>
        <View style={[styles.inner, { backgroundColor: color }]}>
          <Ionicons name={icon} size={28} color="#fff" />
        </View>
      </Pressable>
      <Text style={[styles.label, hint && { color }]}>Hold to {label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', width: 120 },
  button: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  inner: { width: 70, height: 70, borderRadius: 35, alignItems: 'center', justifyContent: 'center' },
  label: {
    marginTop: spacing.sm, fontSize: fontSize.sm, fontWeight: fontWeight.semibold,
    color: colors.text.secondary,
  },
});
