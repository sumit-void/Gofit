import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from '../ui';
import { haptics } from '../../lib/haptics';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';

export function Countdown({ seconds, label, onDone, onCancel }: {
  seconds: number; label: string; onDone: () => void; onCancel: () => void;
}) {
  const [count, setCount] = useState(seconds);
  const pop = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (count <= 0) { onDone(); return; }
    haptics.countdownTick();
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, useNativeDriver: true, speed: 18, bounciness: 14 }).start();
    const timer = setTimeout(() => setCount((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [count]);

  return (
    <LinearGradient colors={[colors.brand.blueDark, '#0B1836', colors.bg.primary]} style={styles.root}>
      <Text style={styles.label}>{label}</Text>
      <Animated.Text
        style={[styles.count, { opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [1.8, 1] }) }] }]}
      >
        {Math.max(1, count)}
      </Animated.Text>
      <View style={styles.actions}>
        <Pressable onPress={onCancel} style={styles.btn}><Text style={styles.btnText}>Cancel</Text></Pressable>
        <Pressable onPress={() => setCount(0)} haptic="none" style={[styles.btn, styles.skip]}>
          <Text style={styles.btnText}>Start now</Text>
        </Pressable>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, color: 'rgba(255,255,255,0.75)' },
  count: { fontSize: 180, lineHeight: 210, fontWeight: fontWeight.black, color: '#fff', marginVertical: spacing.xxl },
  actions: { flexDirection: 'row', gap: spacing.md },
  btn: { paddingHorizontal: spacing.xxl, paddingVertical: spacing.md, borderRadius: radius.full, backgroundColor: 'rgba(255,255,255,0.12)' },
  skip: { backgroundColor: 'rgba(255,255,255,0.24)' },
  btnText: { color: '#fff', fontSize: fontSize.md, fontWeight: fontWeight.semibold },
});
