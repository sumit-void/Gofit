import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable } from './Pressable';
import { useToast } from '../../lib/feedback';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';

export function Toast() {
  const { message, action, id } = useToast();
  const insets = useSafeAreaInsets();
  const slide = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!message) return;
    Animated.spring(slide, { toValue: 1, useNativeDriver: true, bounciness: 6 }).start();
    const timer = setTimeout(() => {
      Animated.timing(slide, { toValue: 0, duration: 180, useNativeDriver: true })
        .start(({ finished }) => finished && useToast.setState({ message: null }));
    }, 3000);
    return () => clearTimeout(timer);
  }, [id]);

  if (!message) return null;
  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={[styles.toast, {
        bottom: insets.bottom + 76, opacity: slide,
        transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }],
      }]}
    >
      <Text style={styles.text} numberOfLines={2}>{message}</Text>
      {action && (
        <Pressable onPress={() => { action.onPress(); useToast.setState({ message: null }); }}>
          <Text style={styles.action}>{action.label}</Text>
        </Pressable>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute', left: spacing.lg, right: 90, flexDirection: 'row', alignItems: 'center', gap: spacing.lg,
    backgroundColor: colors.bg.elevated, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border.default,
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md, elevation: 12,
  },
  text: { flex: 1, color: colors.text.primary, fontSize: fontSize.sm, fontWeight: fontWeight.medium },
  action: { color: colors.accent.greenLight, fontSize: fontSize.sm, fontWeight: fontWeight.bold },
});
