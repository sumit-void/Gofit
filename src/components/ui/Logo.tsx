import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const LENGTH = 2060;

/** The G is a goal ring whose bar climbs to a peak; it draws itself, then the dot rises over the summit. */
export function Logo({ size = 88 }: { size?: number }) {
  const draw = useRef(new Animated.Value(0)).current;
  const dot = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.timing(draw, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }),
      Animated.spring(dot, { toValue: 1, useNativeDriver: true, bounciness: 14 }),
    ]).start();
  }, []);
  return (
    <Animated.View accessible accessibilityRole="image" accessibilityLabel="GoFit logo" style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="150 150 724 724">
        <Defs>
          <LinearGradient id="logo" gradientUnits="userSpaceOnUse" x1="230" y1="800" x2="800" y2="230">
            <Stop offset="0" stopColor="#16A34A" /><Stop offset="0.55" stopColor="#22C55E" /><Stop offset="1" stopColor="#BEF264" />
          </LinearGradient>
        </Defs>
        <AnimatedPath
          d="M613.2 233.9 A296 296 0 1 0 808.0 512.0 L668 512 L560 380 L432 560" fill="none" stroke="url(#logo)" strokeWidth={90} strokeLinecap="round" strokeLinejoin="round"
          strokeDasharray={LENGTH} strokeDashoffset={draw.interpolate({ inputRange: [0, 1], outputRange: [LENGTH, 0] })}
        />
      </Svg>
      <Animated.View style={{ position: 'absolute', width: size, height: size, opacity: dot, transform: [{ translateY: dot.interpolate({ inputRange: [0, 1], outputRange: [size * 0.2, 0] }) }] }}>
        <Svg width={size} height={size} viewBox="150 150 724 724"><Circle cx={738.7} cy={321.7} r={64} fill="#fff" /></Svg>
      </Animated.View>
    </Animated.View>
  );
}
