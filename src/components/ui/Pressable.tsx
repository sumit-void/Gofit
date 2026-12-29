import React, { useRef, useState } from 'react';
import { Animated, GestureResponderEvent, Pressable as RNPressable, PressableProps } from 'react-native';
import { HapticKind, playHaptic } from '../../lib/haptics';

const AnimatedPressable = Animated.createAnimatedComponent(RNPressable);

export interface TapProps extends Omit<PressableProps, 'children'> {
  haptic?: HapticKind;
  children?: React.ReactNode;
}

export function Pressable({ haptic = 'light', onPress, onLongPress, onPressIn, onPressOut, style, ...props }: TapProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const [pressed, setPressed] = useState(false);
  const spring = (toValue: number) =>
    Animated.spring(scale, { toValue, useNativeDriver: true, speed: 40, bounciness: toValue === 1 ? 10 : 0 }).start();

  return (
    <AnimatedPressable
      accessibilityRole={onPress ? 'button' : undefined}
      hitSlop={6}
      {...props}
      onPressIn={(e: GestureResponderEvent) => { setPressed(true); spring(0.96); onPressIn?.(e); }}
      onPressOut={(e: GestureResponderEvent) => { setPressed(false); spring(1); onPressOut?.(e); }}
      onPress={onPress ? (e: GestureResponderEvent) => { playHaptic(haptic); onPress(e); } : undefined}
      onLongPress={onLongPress ? (e: GestureResponderEvent) => { playHaptic('heavy'); onLongPress(e); } : undefined}
      style={[typeof style === 'function' ? style({ pressed }) : style, { transform: [{ scale }] }]}
    />
  );
}
