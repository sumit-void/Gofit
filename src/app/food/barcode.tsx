import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ActivityIndicator, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useStore } from '../../lib/store';
import { Card, Button } from '../../components/ui';
import { lookupBarcode } from '../../lib/api/food';
import { FoodItem } from '../../lib/types';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';

export default function BarcodeScreen() {
  const [barcode, setBarcode] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<FoodItem | null>(null);
  const [error, setError] = useState('');
  const addMealEntry = useStore((s) => s.addMealEntry);

  const handleLookup = async () => {
    if (!barcode.trim()) return;
    setLoading(true);
    setError('');
    setResult(null);
    const food = await lookupBarcode(barcode.trim());
    setLoading(false);
    if (food) {
      setResult(food);
    } else {
      setError('Product not found. Try a different barcode or add manually.');
    }
  };

  const handleAdd = (mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack') => {
    if (!result) return;
    addMealEntry({
      foodItem: result,
      servings: 1,
      mealType,
      date: new Date().toISOString().split('T')[0],
      time: new Date().toISOString(),
    });
    router.back();
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
        </Pressable>
        <Text style={styles.title}>Barcode Scanner</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.content}>
        {/* Camera placeholder for web */}
        <View style={styles.scanArea}>
          <Ionicons name="scan" size={64} color={colors.accent.green} />
          <Text style={styles.scanText}>
            {Platform.OS === 'web'
              ? 'Camera scanning available on mobile'
              : 'Point camera at barcode'}
          </Text>
        </View>

        {/* Manual barcode input */}
        <Card style={styles.inputCard}>
          <Text style={styles.inputTitle}>Enter Barcode Manually</Text>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              value={barcode}
              onChangeText={setBarcode}
              placeholder="e.g., 7622210449283"
              placeholderTextColor={colors.text.muted}
              keyboardType="numeric"
              onSubmitEditing={handleLookup}
            />
            <Button
              title="Search"
              onPress={handleLookup}
              loading={loading}
              size="sm"
            />
          </View>
        </Card>

        {/* Loading */}
        {loading && (
          <View style={styles.loadingRow}>
            <ActivityIndicator color={colors.accent.green} />
            <Text style={styles.loadingText}>Looking up product...</Text>
          </View>
        )}

        {/* Error */}
        {error && (
          <Card style={styles.errorCard}>
            <Ionicons name="alert-circle" size={20} color={colors.status.error} />
            <Text style={styles.errorText}>{error}</Text>
          </Card>
        )}

        {/* Result */}
        {result && (
          <Card style={styles.resultCard}>
            <Text style={styles.resultName}>{result.name}</Text>
            {result.brand && <Text style={styles.resultBrand}>{result.brand}</Text>}

            <View style={styles.nutrientGrid}>
              <NutrientBox label="Calories" value={`${result.calories}`} unit="kcal" color={colors.accent.green} />
              <NutrientBox label="Protein" value={`${result.protein}`} unit="g" color={colors.macro.protein} />
              <NutrientBox label="Carbs" value={`${result.carbs}`} unit="g" color={colors.macro.carbs} />
              <NutrientBox label="Fat" value={`${result.fat}`} unit="g" color={colors.macro.fat} />
            </View>

            <Text style={styles.addLabel}>Add to meal:</Text>
            <View style={styles.mealButtons}>
              {(['breakfast', 'lunch', 'dinner', 'snack'] as const).map((m) => (
                <Pressable
                  key={m}
                  onPress={() => handleAdd(m)}
                  style={({ pressed }) => [styles.mealBtn, pressed && { opacity: 0.85 }]}
                >
                  <Text style={styles.mealBtnText}>{m.charAt(0).toUpperCase() + m.slice(1)}</Text>
                </Pressable>
              ))}
            </View>
          </Card>
        )}

        <Text style={styles.attribution}>
          Food data from OpenFoodFacts (ODbL). openfoodfacts.org
        </Text>
      </View>
    </View>
  );
}

function NutrientBox({ label, value, unit, color }: {
  label: string; value: string; unit: string; color: string;
}) {
  return (
    <View style={styles.nutrientBox}>
      <Text style={[styles.nutrientValue, { color }]}>{value}</Text>
      <Text style={styles.nutrientUnit}>{unit}</Text>
      <Text style={styles.nutrientLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.primary },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: 60,
    paddingBottom: spacing.md,
  },
  backBtn: { padding: spacing.sm },
  title: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.text.primary },
  content: { flex: 1, padding: spacing.lg },
  scanArea: {
    height: 200,
    backgroundColor: colors.bg.card,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.border.subtle,
    borderStyle: 'dashed',
    marginBottom: spacing.lg,
  },
  scanText: { color: colors.text.muted, marginTop: spacing.md, fontSize: fontSize.sm },
  inputCard: { marginBottom: spacing.lg },
  inputTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary, marginBottom: spacing.md },
  inputRow: { flexDirection: 'row', gap: spacing.md },
  input: {
    flex: 1,
    backgroundColor: colors.bg.elevated,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    fontSize: fontSize.md,
    color: colors.text.primary,
  },
  loadingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, marginBottom: spacing.lg },
  loadingText: { color: colors.text.muted, fontSize: fontSize.sm },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.status.errorBg,
    borderColor: 'transparent',
    marginBottom: spacing.lg,
  },
  errorText: { color: colors.status.error, fontSize: fontSize.sm, flex: 1 },
  resultCard: { marginBottom: spacing.lg },
  resultName: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.text.primary },
  resultBrand: { fontSize: fontSize.sm, color: colors.text.muted, marginTop: 2 },
  nutrientGrid: { flexDirection: 'row', marginTop: spacing.lg, gap: spacing.sm },
  nutrientBox: { flex: 1, alignItems: 'center', backgroundColor: colors.bg.elevated, borderRadius: radius.sm, padding: spacing.md },
  nutrientValue: { fontSize: fontSize.xl, fontWeight: fontWeight.bold },
  nutrientUnit: { fontSize: fontSize.xs, color: colors.text.muted },
  nutrientLabel: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  addLabel: { fontSize: fontSize.sm, color: colors.text.muted, marginTop: spacing.lg, marginBottom: spacing.sm },
  mealButtons: { flexDirection: 'row', gap: spacing.sm },
  mealBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    backgroundColor: colors.accent.greenBg,
    borderRadius: radius.sm,
    alignItems: 'center',
  },
  mealBtnText: { fontSize: fontSize.sm, color: colors.accent.green, fontWeight: fontWeight.semibold },
  attribution: { fontSize: fontSize.xs, color: colors.text.muted, textAlign: 'center', marginTop: spacing.xxl },
});
