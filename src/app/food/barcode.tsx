import React, { useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Linking, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, NumberInput, Pressable } from '../../components/ui';
import { lookupBarcode } from '../../lib/api/food';
import { dayFromLink } from '../../lib/dates';
import { toast } from '../../lib/feedback';
import { haptics } from '../../lib/haptics';
import { useStore } from '../../lib/store';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';
import { FoodItem, MealType } from '../../lib/types';

const ERRORS = {
  missing: 'This product isn\'t in the database yet. You can add it with Manual Entry.',
  offline: 'Couldn\'t reach the food database. Check your internet and try again.',
};

export default function BarcodeScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ date?: string }>();
  const date = dayFromLink(params.date);
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [barcode, setBarcode] = useState('');
  const [loading, setLoading] = useState(false);
  const [food, setFood] = useState<FoodItem | null>(null);
  const [grams, setGrams] = useState(100);
  const [error, setError] = useState('');
  const busy = useRef(false);
  const addMealEntry = useStore((s) => s.addMealEntry);

  const lookup = async (code: string) => {
    const clean = code.trim();
    if (!clean || busy.current) return;
    busy.current = true;
    setLoading(true);
    setError('');
    setFood(null);
    const result = await lookupBarcode(clean);
    setLoading(false);
    if (result.food) {
      haptics.success();
      setFood(result.food);
      setGrams(result.portion ?? 100);
    } else {
      haptics.error();
      setError(ERRORS[result.error]);
    }
  };

  const reset = () => { busy.current = false; setFood(null); setError(''); setBarcode(''); };

  const add = (mealType: MealType) => {
    if (!food || !grams) return;
    addMealEntry({ foodItem: food, servings: grams / 100, mealType, date, time: new Date().toISOString() });
    toast(`${food.name} added to ${mealType}`);
    router.back();
  };

  const scanning = permission?.granted && !food && !error && !loading;
  const scaled = (n: number) => Math.round((n * grams) / 100);

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn} accessibilityLabel="Back">
          <Ionicons name="arrow-back" size={22} color={colors.text.primary} />
        </Pressable>
        <Text style={styles.title}>Scan barcode</Text>
        <Pressable onPress={() => setTorch(!torch)} style={styles.iconBtn} accessibilityLabel="Toggle flashlight">
          <Ionicons name={torch ? 'flash' : 'flash-off'} size={20} color={torch ? colors.status.warning : colors.text.primary} />
        </Pressable>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.xxl }}>
        {!food && (
          <View style={styles.scanner}>
            {permission?.granted ? (
              <>
                <CameraView
                  style={StyleSheet.absoluteFill} facing="back" enableTorch={torch}
                  barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
                  onBarcodeScanned={scanning ? ({ data }) => { setBarcode(data); lookup(data); } : undefined}
                />
                <View style={styles.frame} pointerEvents="none" />
                <Text style={styles.scanHint}>{loading ? 'Looking up…' : 'Hold the barcode inside the frame'}</Text>
              </>
            ) : (
              <View style={styles.permission}>
                <Ionicons name="camera-outline" size={44} color={colors.text.secondary} />
                <Text style={styles.permissionText}>Allow the camera to scan food packets</Text>
                <Button
                  title={permission && !permission.canAskAgain ? 'Open settings' : 'Allow camera'}
                  onPress={() => (permission && !permission.canAskAgain && Platform.OS !== 'web' ? Linking.openSettings() : requestPermission())}
                />
              </View>
            )}
            {loading && <ActivityIndicator size="large" color="#fff" style={StyleSheet.absoluteFill} />}
          </View>
        )}

        {error ? (
          <View style={styles.error}>
            <Ionicons name="alert-circle" size={20} color={colors.status.error} />
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={reset}><Text style={styles.link}>Scan again</Text></Pressable>
          </View>
        ) : null}

        {!food && (
          <Card>
            <Text style={styles.label}>Or type the number</Text>
            <View style={styles.inputRow}>
              <TextInput
                style={styles.input} value={barcode} onChangeText={setBarcode} placeholder="8901058000290"
                placeholderTextColor={colors.text.muted} keyboardType="number-pad" returnKeyType="search"
                onSubmitEditing={() => { busy.current = false; lookup(barcode); }}
              />
              <Button title="Search" loading={loading} onPress={() => { busy.current = false; lookup(barcode); }} />
            </View>
          </Card>
        )}

        {food && (
          <Card>
            <Text style={styles.name}>{food.name}</Text>
            {food.brand && <Text style={styles.brand}>{food.brand}</Text>}
            <View style={styles.amountRow}>
              <Text style={[styles.label, { flex: 1, marginBottom: 0 }]}>How much did you have?</Text>
              <View style={styles.amount}>
                <NumberInput style={styles.amountInput} value={grams} onChange={setGrams} />
                <Text style={styles.unit}>g</Text>
              </View>
            </View>
            <View style={styles.nutrients}>
              {[
                ['Calories', scaled(food.calories), 'kcal', colors.accent.green],
                ['Protein', scaled(food.protein), 'g', colors.macro.protein],
                ['Carbs', scaled(food.carbs), 'g', colors.macro.carbs],
                ['Fat', scaled(food.fat), 'g', colors.macro.fat],
              ].map(([label, value, unit, color]) => (
                <View key={label} style={styles.nutrient}>
                  <Text style={[styles.nutrientValue, { color: color as string }]}>{value}</Text>
                  <Text style={styles.nutrientLabel}>{unit}</Text>
                  <Text style={styles.nutrientLabel}>{label}</Text>
                </View>
              ))}
            </View>
            <Text style={[styles.label, { marginTop: spacing.lg }]}>Add to</Text>
            <View style={styles.meals}>
              {(['breakfast', 'lunch', 'dinner', 'snack'] as const).map((m) => (
                <Pressable key={m} haptic="success" onPress={() => add(m)} style={({ pressed }) => [styles.meal, pressed && { opacity: 0.7 }]}>
                  <Text style={styles.mealText}>{m}</Text>
                </Pressable>
              ))}
            </View>
            <Button title="Scan another" variant="ghost" onPress={reset} style={{ marginTop: spacing.md }} />
          </Card>
        )}

        <Text style={styles.credit}>Food data from Open Food Facts (ODbL)</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.primary },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.bg.card, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.text.primary },
  scanner: { height: 320, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: colors.bg.card, marginBottom: spacing.lg, alignItems: 'center', justifyContent: 'center' },
  frame: { width: '78%', height: 130, borderRadius: radius.lg, borderWidth: 3, borderColor: colors.accent.green },
  scanHint: {
    position: 'absolute', bottom: spacing.lg, color: '#fff', fontSize: fontSize.sm, fontWeight: fontWeight.medium,
    backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.lg, overflow: 'hidden',
  },
  permission: { alignItems: 'center', gap: spacing.lg, padding: spacing.xl },
  permissionText: { color: colors.text.secondary, fontSize: fontSize.md, textAlign: 'center' },
  error: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, marginBottom: spacing.lg,
    backgroundColor: colors.status.errorBg, borderRadius: radius.md,
  },
  errorText: { flex: 1, color: colors.text.primary, fontSize: fontSize.sm },
  link: { color: colors.brand.blueLight, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  label: { color: colors.text.secondary, fontSize: fontSize.sm, marginBottom: spacing.sm },
  inputRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  input: { flex: 1, minWidth: 0, backgroundColor: colors.bg.elevated, borderRadius: radius.md, padding: spacing.md, fontSize: fontSize.md, color: colors.text.primary },
  name: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.text.primary },
  brand: { fontSize: fontSize.sm, color: colors.text.secondary, marginTop: 2 },
  amountRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.lg },
  amount: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  amountInput: {
    width: 84, textAlign: 'center', backgroundColor: colors.bg.elevated, borderRadius: radius.md,
    paddingVertical: spacing.sm, color: colors.text.primary, fontSize: fontSize.lg, fontWeight: fontWeight.bold,
  },
  unit: { color: colors.text.secondary, fontSize: fontSize.md },
  nutrients: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  nutrient: { flex: 1, alignItems: 'center', backgroundColor: colors.bg.elevated, borderRadius: radius.md, paddingVertical: spacing.md },
  nutrientValue: { fontSize: fontSize.xl, fontWeight: fontWeight.bold },
  nutrientLabel: { fontSize: fontSize.xs, color: colors.text.secondary },
  meals: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  meal: { flexGrow: 1, minWidth: '46%', alignItems: 'center', paddingVertical: spacing.md, borderRadius: radius.md, backgroundColor: colors.accent.greenBg },
  mealText: { color: colors.accent.greenLight, fontSize: fontSize.md, fontWeight: fontWeight.semibold, textTransform: 'capitalize' },
  credit: { color: colors.text.muted, fontSize: fontSize.xs, textAlign: 'center', marginTop: spacing.xl },
});
