import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable, TextInput, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useStore } from '../../lib/store';
import { Card, ProgressRing, MacroBar, SearchBar } from '../../components/ui';
import { commonFoods, searchFoodsLocal, getFoodsByCategory, FOOD_CATEGORIES } from '../../data/foods';
import { searchUSDA } from '../../lib/api/food';
import { FoodItem, MealType, MealEntry } from '../../lib/types';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';
import { format } from 'date-fns';

const mealTypes: { key: MealType; label: string; icon: keyof typeof Ionicons.glyphMap; color: string }[] = [
  { key: 'breakfast', label: 'Breakfast', icon: 'sunny', color: colors.status.warning },
  { key: 'lunch', label: 'Lunch', icon: 'restaurant', color: colors.accent.green },
  { key: 'dinner', label: 'Dinner', icon: 'moon', color: colors.brand.blue },
  { key: 'snack', label: 'Snack', icon: 'cafe', color: '#8B5CF6' },
];

export default function NutritionScreen() {
  const profile = useStore((s) => s.profile);
  const meals = useStore((s) => s.meals);
  const addMealEntry = useStore((s) => s.addMealEntry);
  const removeMealEntry = useStore((s) => s.removeMealEntry);

  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const todayMeals = meals[todayStr] || [];

  const addWater = useStore((s) => s.addWater);
  const waterLog = useStore((s) => s.waterLog);
  const waterEntries = useStore((s) => s.waterEntries);
  const removeWaterEntry = useStore((s) => s.removeWaterEntry);

  const [addingMeal, setAddingMeal] = useState<MealType | null>(null);
  const [showManual, setShowManual] = useState(false);
  const [showWaterModal, setShowWaterModal] = useState(false);
  const [customWater, setCustomWater] = useState('');

  const totalCals = todayMeals.reduce((s, m) => s + m.foodItem.calories * m.servings, 0);
  const totalProtein = todayMeals.reduce((s, m) => s + m.foodItem.protein * m.servings, 0);
  const totalCarbs = todayMeals.reduce((s, m) => s + m.foodItem.carbs * m.servings, 0);
  const totalFat = todayMeals.reduce((s, m) => s + m.foodItem.fat * m.servings, 0);

  const todayWater = waterLog[todayStr] || 0;
  const todayWaterEntries = waterEntries[todayStr] || [];
  const waterPct = profile.waterTarget > 0 ? Math.min(todayWater / profile.waterTarget, 1) : 0;

  const remainingCals = Math.max(0, profile.calorieTarget - totalCals);
  const remainingProtein = Math.max(0, profile.proteinTarget - totalProtein);
  const remainingCarbs = Math.max(0, profile.carbTarget - totalCarbs);
  const remainingFat = Math.max(0, profile.fatTarget - totalFat);

  const mealSuggestions = useMemo(() => {
    if (remainingCals <= 0) return [];
    return commonFoods
      .filter((f) => f.calories <= remainingCals && f.protein <= remainingProtein + 10 && f.carbs <= remainingCarbs + 20 && f.fat <= remainingFat + 10)
      .sort((a, b) => {
        const aScore = (a.protein / Math.max(1, remainingProtein)) * 3 + (a.calories / Math.max(1, remainingCals));
        const bScore = (b.protein / Math.max(1, remainingProtein)) * 3 + (b.calories / Math.max(1, remainingCals));
        return bScore - aScore;
      })
      .slice(0, 5);
  }, [remainingCals, remainingProtein, remainingCarbs, remainingFat]);

  const handleAddFood = (food: FoodItem, mealType: MealType, servings: number = 1) => {
    addMealEntry({
      foodItem: food,
      servings,
      mealType,
      date: todayStr,
      time: new Date().toISOString(),
    });
    setAddingMeal(null);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.screenTitle}>Nutrition</Text>

      {/* Daily Summary */}
      <Card style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <ProgressRing
            progress={profile.calorieTarget > 0 ? totalCals / profile.calorieTarget : 0}
            size={130}
            strokeWidth={12}
            color={totalCals > profile.calorieTarget ? colors.status.error : colors.accent.green}
            value={`${Math.round(totalCals)}`}
            label="kcal eaten"
            sublabel={`${Math.max(profile.calorieTarget - totalCals, 0)} left`}
          />
          <View style={styles.macroSummary}>
            <MacroBar label="Protein" current={totalProtein} target={profile.proteinTarget} color={colors.macro.protein} />
            <MacroBar label="Carbs" current={totalCarbs} target={profile.carbTarget} color={colors.macro.carbs} />
            <MacroBar label="Fat" current={totalFat} target={profile.fatTarget} color={colors.macro.fat} />
          </View>
        </View>
      </Card>

      {/* Quick Actions */}
      <View style={styles.quickRow}>
        <Pressable
          onPress={() => router.push('/food/barcode')}
          style={({ pressed }) => [styles.quickBtn, pressed && { opacity: 0.85 }]}
        >
          <Ionicons name="barcode" size={20} color={colors.status.info} />
          <Text style={styles.quickBtnText}>Scan Barcode</Text>
        </Pressable>
        <Pressable
          onPress={() => setShowManual(true)}
          style={({ pressed }) => [styles.quickBtn, pressed && { opacity: 0.85 }]}
        >
          <Ionicons name="create" size={20} color={colors.accent.green} />
          <Text style={styles.quickBtnText}>Manual Entry</Text>
        </Pressable>
      </View>

      {/* Meal Sections */}
      {mealTypes.map(({ key, label, icon, color }) => {
        const mealEntries = todayMeals.filter((m) => m.mealType === key);
        const mealCals = mealEntries.reduce((s, m) => s + m.foodItem.calories * m.servings, 0);

        return (
          <Card key={key} style={styles.mealCard}>
            <Pressable
              onPress={() => setAddingMeal(key)}
              style={styles.mealHeader}
            >
              <View style={styles.mealHeaderLeft}>
                <View style={[styles.mealIcon, { backgroundColor: color + '20' }]}>
                  <Ionicons name={icon} size={18} color={color} />
                </View>
                <View>
                  <Text style={styles.mealTitle}>{label}</Text>
                  <Text style={styles.mealCals}>{mealCals} kcal</Text>
                </View>
              </View>
              <Ionicons name="add-circle" size={28} color={color} />
            </Pressable>

            {mealEntries.map((entry) => (
              <View key={entry.id} style={styles.entryRow}>
                <View style={styles.entryInfo}>
                  <Text style={styles.entryName}>{entry.foodItem.name}</Text>
                  <Text style={styles.entryMeta}>
                    {entry.servings > 1 ? `${entry.servings}x ` : ''}
                    {Math.round(entry.foodItem.calories * entry.servings)} kcal &middot;{' '}
                    P:{Math.round(entry.foodItem.protein * entry.servings)}g{' '}
                    C:{Math.round(entry.foodItem.carbs * entry.servings)}g{' '}
                    F:{Math.round(entry.foodItem.fat * entry.servings)}g
                  </Text>
                </View>
                <Pressable onPress={() => removeMealEntry(todayStr, entry.id)}>
                  <Ionicons name="close-circle" size={20} color={colors.text.muted} />
                </Pressable>
              </View>
            ))}
          </Card>
        );
      })}

      {/* Water Tracking */}
      <Card style={styles.waterCard}>
        <Pressable onPress={() => setShowWaterModal(true)} style={styles.waterHeader}>
          <View style={styles.waterLeft}>
            <View style={styles.waterIconWrap}>
              <Ionicons name="water" size={18} color={colors.brand.blue} />
            </View>
            <View>
              <Text style={styles.waterTitle}>Water Intake</Text>
              <Text style={styles.waterSub}>{(todayWater / 1000).toFixed(1)}L / {(profile.waterTarget / 1000).toFixed(1)}L</Text>
            </View>
          </View>
          <Text style={styles.waterPct}>{Math.round(waterPct * 100)}%</Text>
        </Pressable>
        <View style={styles.waterTrack}>
          <LinearGradient
            colors={waterPct >= 1 ? [colors.accent.green, colors.accent.greenDark] : [colors.brand.blue, '#1D4ED8']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={[styles.waterFill, { width: `${waterPct * 100}%` }]}
          />
        </View>
        <View style={styles.waterBtnRow}>
          {[150, 250, 500, 750].map((ml) => (
            <Pressable key={ml} onPress={() => addWater(ml)} style={({ pressed }) => [styles.waterQuickBtn, pressed && { opacity: 0.7 }]}>
              <Ionicons name="water-outline" size={14} color={colors.brand.blue} />
              <Text style={styles.waterQuickText}>{ml}ml</Text>
            </Pressable>
          ))}
        </View>
        {todayWaterEntries.length > 0 && (
          <View style={styles.waterHistory}>
            {todayWaterEntries.slice(-4).reverse().map((e) => (
              <View key={e.id} style={styles.waterEntryRow}>
                <Text style={styles.waterEntryTime}>{format(new Date(e.time), 'h:mm a')}</Text>
                <Text style={styles.waterEntryAmt}>{e.amount}ml</Text>
                <Pressable onPress={() => removeWaterEntry(todayStr, e.id)}>
                  <Ionicons name="close-circle-outline" size={16} color={colors.text.muted} />
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </Card>

      {/* AI Meal Suggestions */}
      {remainingCals > 100 && mealSuggestions.length > 0 && (
        <Card style={styles.suggestCard}>
          <View style={styles.suggestHeader}>
            <View style={styles.suggestLeft}>
              <Ionicons name="bulb" size={18} color={colors.status.warning} />
              <Text style={styles.suggestTitle}>AI Meal Suggestions</Text>
            </View>
            <Text style={styles.suggestSub}>{remainingCals} kcal left</Text>
          </View>
          <Text style={styles.suggestHint}>
            Need {Math.round(remainingProtein)}g protein, {Math.round(remainingCarbs)}g carbs, {Math.round(remainingFat)}g fat
          </Text>
          {mealSuggestions.map((food) => (
            <Pressable
              key={food.id}
              onPress={() => handleAddFood(food, 'snack')}
              style={({ pressed }) => [styles.suggestItem, pressed && { backgroundColor: colors.bg.elevated }]}
            >
              <View style={styles.suggestInfo}>
                <Text style={styles.suggestName}>{food.name}</Text>
                <Text style={styles.suggestMeta}>
                  {food.calories} kcal · P:{food.protein}g C:{food.carbs}g F:{food.fat}g
                </Text>
              </View>
              <Ionicons name="add-circle" size={22} color={colors.accent.green} />
            </Pressable>
          ))}
        </Card>
      )}

      <View style={{ height: 40 }} />

      {/* Food Search Modal */}
      {addingMeal && (
        <FoodSearchModal
          visible={true}
          mealType={addingMeal}
          onClose={() => setAddingMeal(null)}
          onSelect={handleAddFood}
        />
      )}

      {/* Manual Entry Modal */}
      {showManual && (
        <ManualEntryModal
          visible={true}
          onClose={() => setShowManual(false)}
          onSave={(food) => {
            handleAddFood(food, 'snack');
            setShowManual(false);
          }}
        />
      )}

      {/* Water Details Modal */}
      <Modal visible={showWaterModal} animationType="slide" transparent onRequestClose={() => setShowWaterModal(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setShowWaterModal(false)}>
          <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Water Intake</Text>
              <Pressable onPress={() => setShowWaterModal(false)}>
                <Ionicons name="close" size={24} color={colors.text.primary} />
              </Pressable>
            </View>

            <View style={{ alignItems: 'center', marginBottom: spacing.lg }}>
              <Text style={{ fontSize: fontSize.xxxl, fontWeight: fontWeight.bold, color: colors.brand.blue }}>
                {(todayWater / 1000).toFixed(1)}L
              </Text>
              <Text style={{ fontSize: fontSize.sm, color: colors.text.muted }}>
                of {(profile.waterTarget / 1000).toFixed(1)}L daily goal ({Math.round(waterPct * 100)}%)
              </Text>
              <View style={[styles.waterTrack, { width: '100%', marginTop: spacing.md }]}>
                <LinearGradient
                  colors={waterPct >= 1 ? [colors.accent.green, colors.accent.greenDark] : [colors.brand.blue, '#1D4ED8']}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                  style={[styles.waterFill, { width: `${waterPct * 100}%` }]}
                />
              </View>
            </View>

            <Text style={{ fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.text.secondary, marginBottom: spacing.sm }}>
              Quick Add
            </Text>
            <View style={styles.waterBtnRow}>
              {[150, 250, 500, 750].map((ml) => (
                <Pressable key={ml} onPress={() => addWater(ml)} style={({ pressed }) => [styles.waterQuickBtn, pressed && { opacity: 0.7 }]}>
                  <Ionicons name="water-outline" size={14} color={colors.brand.blue} />
                  <Text style={styles.waterQuickText}>{ml}ml</Text>
                </Pressable>
              ))}
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg }}>
              <TextInput
                style={[styles.textInput, { flex: 1 }]}
                value={customWater}
                onChangeText={setCustomWater}
                placeholder="Custom amount (ml)"
                placeholderTextColor={colors.text.muted}
                keyboardType="numeric"
              />
              <Pressable
                onPress={() => {
                  const ml = parseInt(customWater);
                  if (ml > 0) { addWater(ml); setCustomWater(''); }
                }}
                style={{ backgroundColor: colors.brand.blue, borderRadius: radius.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg }}
              >
                <Text style={{ color: '#fff', fontWeight: fontWeight.bold }}>Add</Text>
              </Pressable>
            </View>

            {todayWaterEntries.length > 0 && (
              <>
                <Text style={{ fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.text.secondary, marginTop: spacing.xl, marginBottom: spacing.sm }}>
                  Today's Log
                </Text>
                {todayWaterEntries.slice().reverse().map((e) => (
                  <View key={e.id} style={styles.waterEntryRow}>
                    <Text style={styles.waterEntryTime}>{format(new Date(e.time), 'h:mm a')}</Text>
                    <Text style={styles.waterEntryAmt}>{e.amount}ml</Text>
                    <Pressable onPress={() => removeWaterEntry(todayStr, e.id)}>
                      <Ionicons name="close-circle-outline" size={16} color={colors.text.muted} />
                    </Pressable>
                  </View>
                ))}
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

function FoodSearchModal({ visible, mealType, onClose, onSelect }: {
  visible: boolean; mealType: MealType;
  onClose: () => void; onSelect: (food: FoodItem, meal: MealType, servings: number) => void;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<FoodItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [tab, setTab] = useState<'local' | 'search'>('local');
  const [servings, setServings] = useState<Record<string, string>>({});
  const [category, setCategory] = useState<string>('All');

  const handleSearch = async () => {
    if (!query.trim()) return;
    setSearching(true);
    if (tab === 'local') {
      setResults(searchFoodsLocal(query));
      setSearching(false);
    } else {
      const r = await searchUSDA(query);
      setResults(r);
      setSearching(false);
    }
  };

  const getLocalResults = () => {
    let foods = category === 'All' ? commonFoods : getFoodsByCategory(category);
    if (query) {
      const q = query.toLowerCase();
      foods = foods.filter(
        (f) => f.name.toLowerCase().includes(q) ||
               (f.brand && f.brand.toLowerCase().includes(q))
      );
    }
    return foods;
  };

  const localResults = getLocalResults();

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              Add to {mealType.charAt(0).toUpperCase() + mealType.slice(1)}
            </Text>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={24} color={colors.text.primary} />
            </Pressable>
          </View>

          <SearchBar
            value={query}
            onChangeText={(t) => { setQuery(t); }}
            placeholder="Search foods... (e.g. dal, biryani, paneer)"
            onSubmit={handleSearch}
          />

          <View style={styles.tabRow}>
            <Pressable
              onPress={() => setTab('local')}
              style={[styles.tab, tab === 'local' && styles.tabActive]}
            >
              <Text style={[styles.tabText, tab === 'local' && styles.tabTextActive]}>Common</Text>
            </Pressable>
            <Pressable
              onPress={() => { setTab('search'); if (query) handleSearch(); }}
              style={[styles.tab, tab === 'search' && styles.tabActive]}
            >
              <Text style={[styles.tabText, tab === 'search' && styles.tabTextActive]}>USDA Search</Text>
            </Pressable>
          </View>

          {tab === 'local' && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ flexGrow: 0, flexShrink: 0, height: 36 }}
              contentContainerStyle={styles.categoryRow}
            >
              {FOOD_CATEGORIES.map((cat) => {
                const isActive = category === cat;
                const count = cat === 'All' ? commonFoods.length : getFoodsByCategory(cat).length;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setCategory(cat)}
                    style={[styles.categoryChip, isActive && styles.categoryChipActive]}
                  >
                    <Text style={[styles.categoryText, isActive && styles.categoryTextActive]}>
                      {cat}
                    </Text>
                    <Text style={[styles.categoryCount, isActive && styles.categoryCountActive]}>
                      {count}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}

          <ScrollView style={styles.foodList}>
            {(tab === 'local' ? localResults : results).map((food) => (
              <Pressable
                key={food.id}
                onPress={() => onSelect(food, mealType, parseFloat(servings[food.id] || '1') || 1)}
                style={({ pressed }) => [styles.foodItem, pressed && { backgroundColor: colors.bg.elevated }]}
              >
                <View style={styles.foodInfo}>
                  <Text style={styles.foodName}>{food.name}</Text>
                  <View style={styles.foodMetaRow}>
                    {food.category && (
                      <Text style={styles.foodCategory}>{food.category}</Text>
                    )}
                    {food.brand && <Text style={styles.foodBrand}>{food.brand}</Text>}
                  </View>
                  <Text style={styles.foodNutrients}>
                    {food.calories} kcal &middot; P:{food.protein}g C:{food.carbs}g F:{food.fat}g
                    <Text style={styles.foodServing}> per {food.servingSize}{food.servingUnit}</Text>
                  </Text>
                </View>
                <View style={styles.servingInput}>
                  <TextInput
                    style={styles.servingField}
                    value={servings[food.id] || '1'}
                    onChangeText={(t) => setServings({ ...servings, [food.id]: t })}
                    keyboardType="numeric"
                    onPressIn={(e) => e.stopPropagation()}
                  />
                  <Ionicons name="add-circle" size={24} color={colors.accent.green} />
                </View>
              </Pressable>
            ))}
            {tab === 'local' && localResults.length === 0 && (
              <Text style={styles.emptyText}>No foods found. Try a different search or category.</Text>
            )}
            {tab === 'search' && results.length === 0 && !searching && query && (
              <Text style={styles.emptyText}>No results. Try a different search term.</Text>
            )}
            {searching && <Text style={styles.emptyText}>Searching...</Text>}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function ManualEntryModal({ visible, onClose, onSave }: {
  visible: boolean; onClose: () => void; onSave: (food: FoodItem) => void;
}) {
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const addCustomFood = useStore((s) => s.addCustomFood);

  const handleSave = () => {
    if (!name.trim()) return;
    const food: FoodItem = {
      id: 'custom_' + Date.now(),
      name: name.trim(),
      servingSize: 1,
      servingUnit: 'serving',
      calories: parseFloat(calories) || 0,
      protein: parseFloat(protein) || 0,
      carbs: parseFloat(carbs) || 0,
      fat: parseFloat(fat) || 0,
      isCustom: true,
    };
    addCustomFood(food);
    onSave(food);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Manual Entry</Text>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={24} color={colors.text.primary} />
            </Pressable>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Food Name</Text>
            <TextInput
              style={styles.textInput}
              value={name}
              onChangeText={setName}
              placeholder="e.g., Chicken Salad"
              placeholderTextColor={colors.text.muted}
            />
          </View>

          <View style={styles.inputRow}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.inputLabel}>Calories</Text>
              <TextInput
                style={styles.textInput}
                value={calories}
                onChangeText={setCalories}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={colors.text.muted}
              />
            </View>
          </View>

          <View style={styles.inputRow}>
            {[
              { label: 'Protein (g)', state: protein, setter: setProtein },
              { label: 'Carbs (g)', state: carbs, setter: setCarbs },
              { label: 'Fat (g)', state: fat, setter: setFat },
            ].map(({ label, state, setter }) => (
              <View key={label} style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.inputLabel}>{label}</Text>
                <TextInput
                  style={styles.textInput}
                  value={state}
                  onChangeText={setter}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={colors.text.muted}
                />
              </View>
            ))}
          </View>

          <Pressable onPress={handleSave} style={styles.saveBtn}>
            <Text style={styles.saveBtnText}>Add Food</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.primary },
  content: { padding: spacing.lg, paddingTop: 60 },
  screenTitle: {
    fontSize: fontSize.xxxl,
    fontWeight: fontWeight.bold,
    color: colors.text.primary,
    marginBottom: spacing.xxl,
  },
  summaryCard: { marginBottom: spacing.lg },
  summaryRow: { flexDirection: 'row', alignItems: 'center' },
  macroSummary: { flex: 1, marginLeft: spacing.xl },
  quickRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.xxl },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg.card,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    gap: spacing.sm,
  },
  quickBtnText: { fontSize: fontSize.sm, color: colors.text.secondary, fontWeight: fontWeight.medium },
  mealCard: { marginBottom: spacing.md },
  mealHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mealHeaderLeft: { flexDirection: 'row', alignItems: 'center' },
  mealIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  mealTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  mealCals: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
    marginTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  entryInfo: { flex: 1, marginRight: spacing.sm },
  entryName: { fontSize: fontSize.sm, color: colors.text.primary, fontWeight: fontWeight.medium },
  entryMeta: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalContent: {
    backgroundColor: colors.bg.primary,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  modalTitle: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.text.primary },
  tabRow: { flexDirection: 'row', marginVertical: spacing.md, gap: spacing.sm },
  tab: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: radius.sm,
    backgroundColor: colors.bg.card,
  },
  tabActive: { backgroundColor: colors.accent.greenBg },
  tabText: { fontSize: fontSize.sm, color: colors.text.muted },
  tabTextActive: { color: colors.accent.green, fontWeight: fontWeight.semibold },
  foodList: { marginTop: spacing.sm, flex: 1 },
  foodItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  foodInfo: { flex: 1, marginRight: spacing.sm },
  foodName: { fontSize: fontSize.md, color: colors.text.primary, fontWeight: fontWeight.medium },
  foodMetaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 2 },
  foodCategory: {
    fontSize: 10,
    color: colors.brand.blue,
    backgroundColor: colors.brand.blueBg,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    overflow: 'hidden',
  },
  foodBrand: { fontSize: fontSize.xs, color: colors.text.muted },
  foodNutrients: { fontSize: fontSize.xs, color: colors.text.secondary, marginTop: 2 },
  foodServing: { color: colors.text.muted },
  categoryRow: { paddingHorizontal: 0, gap: spacing.xs, paddingBottom: spacing.sm },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.bg.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    gap: 4,
  },
  categoryChipActive: {
    backgroundColor: colors.brand.blueBg,
    borderColor: colors.brand.blue,
  },
  categoryText: { fontSize: fontSize.xs, color: colors.text.muted },
  categoryTextActive: { color: colors.brand.blue, fontWeight: fontWeight.semibold },
  categoryCount: { fontSize: 10, color: colors.text.muted },
  categoryCountActive: { color: colors.brand.blue },
  servingInput: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  servingField: {
    width: 40,
    backgroundColor: colors.bg.elevated,
    borderRadius: radius.sm,
    paddingVertical: 4,
    paddingHorizontal: spacing.sm,
    color: colors.text.primary,
    textAlign: 'center',
    fontSize: fontSize.sm,
  },
  emptyText: { color: colors.text.muted, textAlign: 'center', marginTop: spacing.xxl },

  // Manual Entry
  inputGroup: { marginBottom: spacing.md },
  inputLabel: { fontSize: fontSize.sm, color: colors.text.muted, marginBottom: spacing.xs },
  textInput: {
    backgroundColor: colors.bg.card,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    fontSize: fontSize.md,
    color: colors.text.primary,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  inputRow: { flexDirection: 'row', gap: spacing.md },
  saveBtn: {
    backgroundColor: colors.accent.green,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  saveBtnText: { color: colors.text.inverse, fontWeight: fontWeight.bold, fontSize: fontSize.md },

  // Water Tracking
  waterCard: { marginBottom: spacing.md, marginTop: spacing.md },
  waterHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  waterLeft: { flexDirection: 'row', alignItems: 'center' },
  waterIconWrap: {
    width: 36, height: 36, borderRadius: radius.sm,
    backgroundColor: colors.brand.blueBg, alignItems: 'center', justifyContent: 'center',
    marginRight: spacing.md,
  },
  waterTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  waterSub: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
  waterPct: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.brand.blue },
  waterTrack: { height: 8, backgroundColor: colors.bg.elevated, borderRadius: radius.full, overflow: 'hidden', marginBottom: spacing.md },
  waterFill: { height: '100%', borderRadius: radius.full },
  waterBtnRow: { flexDirection: 'row', gap: spacing.sm },
  waterQuickBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.brand.blueBg, borderRadius: radius.sm, paddingVertical: 8, gap: 4,
  },
  waterQuickText: { color: colors.brand.blue, fontSize: fontSize.xs, fontWeight: fontWeight.semibold },
  waterHistory: { marginTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border.subtle, paddingTop: spacing.sm },
  waterEntryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  waterEntryTime: { fontSize: fontSize.xs, color: colors.text.muted, flex: 1 },
  waterEntryAmt: { fontSize: fontSize.sm, color: colors.brand.blue, fontWeight: fontWeight.medium, marginRight: spacing.sm },

  // AI Meal Suggestions
  suggestCard: { marginBottom: spacing.md },
  suggestHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xs },
  suggestLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  suggestTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  suggestSub: { fontSize: fontSize.sm, fontWeight: fontWeight.bold, color: colors.accent.green },
  suggestHint: { fontSize: fontSize.xs, color: colors.text.muted, marginBottom: spacing.md },
  suggestItem: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border.subtle,
  },
  suggestInfo: { flex: 1, marginRight: spacing.sm },
  suggestName: { fontSize: fontSize.sm, fontWeight: fontWeight.medium, color: colors.text.primary },
  suggestMeta: { fontSize: fontSize.xs, color: colors.text.muted, marginTop: 2 },
});
