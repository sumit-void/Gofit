import React, { useEffect, useRef } from 'react';
import {
  Animated, KeyboardAvoidingView, Modal, PanResponder, Pressable as RNPressable, ScrollView, StyleSheet, Text, useWindowDimensions, View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable } from './Pressable';
import { Toast } from './Toast';
import { haptics } from '../../lib/haptics';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';

interface SheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  /** Fixed tall sheet whose children manage their own scrolling (for long lists). */
  tall?: boolean;
  footer?: React.ReactNode;
}

export function Sheet({ visible, onClose, title, children, tall, footer }: SheetProps) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const maxHeight = height - insets.top - spacing.xxl;

  const y = useRef(new Animated.Value(height)).current;
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    if (!visible) return;
    y.setValue(height);
    Animated.spring(y, { toValue: 0, useNativeDriver: true, speed: 14, bounciness: 3 }).start();
  }, [visible]);

  const drag = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && g.dy > Math.abs(g.dx),
    onPanResponderMove: (_, g) => y.setValue(Math.max(0, g.dy)),
    onPanResponderRelease: (_, g) => {
      if (g.dy > 110 || g.vy > 0.9) {
        haptics.light();
        Animated.timing(y, { toValue: 900, duration: 180, useNativeDriver: true }).start(() => close.current());
      } else {
        Animated.spring(y, { toValue: 0, useNativeDriver: true }).start();
      }
    },
    onPanResponderTerminate: () => { Animated.spring(y, { toValue: 0, useNativeDriver: true }).start(); },
  })).current;

  return (
    <Modal
      visible={visible} transparent animationType="fade" onRequestClose={onClose}
      statusBarTranslucent navigationBarTranslucent
    >
      <KeyboardAvoidingView behavior="padding" style={styles.root}>
        <RNPressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
        <Animated.View style={[styles.sheet, { maxHeight, paddingBottom: insets.bottom + spacing.lg, transform: [{ translateY: y }] }, tall && { height: maxHeight, flexShrink: 1 }]}>
          <View {...drag.panHandlers}>
            <View style={styles.grabber} />
            <View style={styles.header}>
            <Text style={styles.title} numberOfLines={1}>{title}</Text>
            <Pressable onPress={onClose} style={styles.close} accessibilityLabel="Close sheet">
              <Ionicons name="close" size={20} color={colors.text.secondary} />
            </Pressable>
            </View>
          </View>
          {tall ? <View style={styles.fill}>{children}</View> : (
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={styles.shrink}>
              {children}
            </ScrollView>
          )}
          {footer}
        </Animated.View>
      </KeyboardAvoidingView>
      <Toast />
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.7)' },
  sheet: {
    backgroundColor: colors.bg.secondary, paddingHorizontal: spacing.lg, paddingTop: spacing.sm,
    borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, borderColor: colors.border.subtle,
    flexShrink: 1,
  },
  grabber: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border.default, alignSelf: 'center', marginBottom: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.lg },
  title: { flex: 1, fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.text.primary },
  close: {
    width: 32, height: 32, borderRadius: radius.full, backgroundColor: colors.bg.elevated,
    alignItems: 'center', justifyContent: 'center',
  },
  fill: { flex: 1 },
  shrink: { flexGrow: 0, flexShrink: 1 },
});
