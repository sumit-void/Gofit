import React, { useEffect, useState, useMemo, useRef } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useStore } from '../../lib/store';
import { Button, Card, MacroBar, NumberInput, Pressable, ProgressRing, SearchBar, Sheet } from '../../components/ui';
import { commonFoods, getFoodsByCategory, FOOD_CATEGORIES } from '../../data/foods';
import { searchUSDA } from '../../lib/api/food';
import { FoodItem, MealEntry, MealType } from '../../lib/types';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';
import { adviseFood } from '../../lib/coach';
import { parseNum } from '../../lib/calculators';
import { parseDay, relativeDay, shiftDay, useToday } from '../../lib/dates';
import { toast } from '../../lib/feedback';
import { haptics } from '../../lib/haptics';
import { suitsMe } from '../../lib/foodFacts';
import { MEALS, mealForNow } from '../../lib/meals';
import { native } from '../../native';
import { EditEntry } from '../../components/food/EditEntry';
import { FoodPreferences } from '../../components/food/FoodPreferences';
import { differenceInCalendarDays, format } from 'date-fns';

export default function NutritionScreen() {
  const profile = useStore((s) => s.profile);
  const meals = useStore((s) => s.meals);
  const addMealEntry = useStore((s) => s.addMealEntry);
  const removeMealEntry = useStore((s) => s.removeMealEntry);

  const today = useToday();
  const [daysBack, setDaysBack] = useState(0);
  const todayStr = shiftDay(today, -daysBack);
  const todayMeals = meals[todayStr] || [];

  const addWater = useStore((s) => s.addWater);
  const waterLog = useStore((s) => s.waterLog);
  const waterEntries = useStore((s) => s.waterEntries);
  const removeWaterEntry = useStore((s) => s.removeWaterEntry);

  const [addingMeal, setAddingMeal] = useState<MealType | null>(null);
  const [showManual, setShowManual] = useState(false);
  const [showWaterModal, setShowWaterModal] = useState(false);
  const [customWater, setCustomWater] = useState('');

  const requested = useStore((s) => s.foodRequested);
  useEffect(() => {
    if (!requested) return;
    useStore.setState({ foodRequested: false });
    setDaysBack(0);
    setAddingMeal(mealForNow());
  }, [requested]);

  const foodDay = useStore((s) => s.foodDay);
  useEffect(() => {
    if (!foodDay) return;
    useStore.setState({ foodDay: null });
    setDaysBack(Math.max(0, differenceInCalendarDays(parseDay(today), parseDay(foodDay))));
  }, [foodDay]);
  const [editing, setEditing] = useState<MealEntry | null>(null);
  const [showPrefs, setShowPrefs] = useState(false);
  const log = (mode: string) => router.push({ pathname: '/food/log', params: { mode, date: todayStr } });

  const totalCals = todayMeals.reduce((s, m) => s + m.foodItem.calories * m.servings, 0);
  const totalProtein = todayMeals.reduce((s, m) => s + m.foodItem.protein * m.servings, 0);
  const totalCarbs = todayMeals.reduce((s, m) => s + m.foodItem.carbs * m.servings, 0);
  const totalFat = todayMeals.reduce((s, m) => s + m.foodItem.fat * m.servings, 0);

  const todayWater = waterLog[todayStr] || 0;
  const todayWaterEntries = waterEntries[todayStr] || [];
  const waterPct = profile.waterTarget > 0 ? Math.min(todayWater / profile.waterTarget, 1) : 0;

  const remainingCals = Math.round(Math.max(0, profile.calorieTarget - totalCals));
  const remainingProtein = Math.max(0, profile.proteinTarget - totalProtein);
  const remainingCarbs = Math.max(0, profile.carbTarget - totalCarbs);
  const remainingFat = Math.max(0, profile.fatTarget - totalFat);

  const nudge = adviseFood(profile, { kcal: totalCals, protein: totalProtein }, commonFoods, daysBack ? 21 : new Date().getHours(), (f) => suitsMe(f, profile));

  const mealSuggestions = useMemo(() => {
    if (remainingCals <= 0) return [];
    return commonFoods
      .filter((f) => suitsMe(f, profile) && f.calories <= remainingCals && f.protein <= remainingProtein + 10 && f.carbs <= remainingCarbs + 20 && f.fat <= remainingFat + 10)
      .sort((a, b) => {
        const aScore = (a.protein / Math.max(1, remainingProtein)) * 3 + (a.calories / Math.max(1, remainingCals));
        const bScore = (b.protein / Math.max(1, remainingProtein)) * 3 + (b.calories / Math.max(1, remainingCals));
        return bScore - aScore;
      })
      .slice(0, 5);
  }, [remainingCals, remainingProtein, remainingCarbs, remainingFat, profile.diet, profile.vegan, profile.allergies]);

  const handleAddFood = (food: FoodItem, mealType: MealType, servings: number = 1) => {
    addMealEntry({
      foodItem: food,
      servings,
      mealType,
      date: todayStr,
      time: new Date().toISOString(),
    });
    setAddingMeal(null);
    haptics.success();
    const added = useStore.getState().meals[todayStr];
    const id = added[added.length - 1].id;
    toast(`${food.name} added to ${mealType}`, { label: 'Undo', onPress: () => removeMealEntry(todayStr, id) });
  };

  const drink = (ml: number) => {
    addWater(ml, todayStr);
    if (todayWater < profile.waterTarget && todayWater + ml >= profile.waterTarget) {
      haptics.celebrate();
      toast('Water goal reached for the day');
    }
  };

  const remove = (id: string, name: string) => {
    const entry = todayMeals.find((m) => m.id === id);
    removeMealEntry(todayStr, id);
    if (entry) toast(`${name} removed`, { label: 'Undo', onPress: () => addMealEntry(entry) });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.titleRow}>
        <Text style={styles.screenTitle}>Food</Text>
        <Pressable onPress={() => setShowPrefs(true)} style={styles.dayBtn} accessibilityLabel="What you eat"><Ionicons name="options" size={20} color={colors.text.primary} /></Pressable>
        <Pressable onPress={() => router.push('/food/story')} style={styles.dayBtn} accessibilityLabel="Your food story"><Ionicons name="calendar" size={20} color={colors.text.primary} /></Pressable>
      </View>

      <View style={styles.dayRow}>
        <Pressable haptic="select" onPress={() => setDaysBack(daysBack + 1)} style={styles.dayBtn} accessibilityLabel="Previous day">
          <Ionicons name="chevron-back" size={20} color={colors.text.primary} />
        </Pressable>
        <Text style={styles.dayText}>{relativeDay(todayStr, today)}</Text>
        <Pressable
          haptic="select" disabled={daysBack === 0} onPress={() => setDaysBack(daysBack - 1)}
          style={[styles.dayBtn, daysBack === 0 && { opacity: 0.3 }]} accessibilityLabel="Next day"
        >
          <Ionicons name="chevron-forward" size={20} color={colors.text.primary} />
        </Pressable>
      </View>

      <Pressable onPress={() => log('text')} style={styles.tell} accessibilityLabel="Tell me what you ate">
        <Text style={styles.tellText}>What did you eat?</Text>
        {!!native && <Pressable haptic="medium" onPress={() => log('voice')} style={styles.tellBtn} accessibilityLabel="Say what you ate"><Ionicons name="mic" size={22} color={colors.text.inverse} /></Pressable>}
        <Pressable haptic="medium" onPress={() => log('photo')} style={styles.tellBtn} accessibilityLabel="Photograph your plate"><Ionicons name="camera" size={22} color={colors.text.inverse} /></Pressable>
      </Pressable>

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
            sublabel={`${remainingCals} left`}
          />
          <View style={styles.macroSummary}>
            <MacroBar label="Protein" current={totalProtein} target={profile.proteinTarget} color={colors.macro.protein} />
            <MacroBar label="Carbs" current={totalCarbs} target={profile.carbTarget} color={colors.macro.carbs} />
            <MacroBar label="Fat" current={totalFat} target={profile.fatTarget} color={colors.macro.fat} />
          </View>
        </View>
      </Card>

      <Card style={styles.nudge}>
        <View style={styles.nudgeRow}>
          <Ionicons name="fitness" size={18} color={colors.accent.greenLight} />
          <Text style={styles.nudgeText}>{nudge.text}</Text>
        </View>
        {nudge.food && (
          <Pressable haptic="medium" onPress={() => handleAddFood(nudge.food!, mealForNow(), nudge.servings)} style={styles.nudgeAdd}>
            <Text style={styles.nudgeFood}>
              {nudge.servings !== 1 ? `${nudge.servings} × ` : ''}{nudge.food.name}, {Math.round(nudge.food.protein * nudge.servings!)} g protein
            </Text>
            <Ionicons name="add-circle" size={24} color={colors.accent.green} />
          </Pressable>
        )}
      </Card>

      {/* Quick Actions */}
      <View style={styles.quickRow}>
        <Pressable
          onPress={() => router.push({ pathname: '/food/barcode', params: { date: todayStr } })}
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
      {MEALS.map(({ key, label, icon, color }) => {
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
                  <Text style={styles.mealCals}>{Math.round(mealCals)} kcal</Text>
                </View>
              </View>
              <Ionicons name="add-circle" size={28} color={color} />
            </Pressable>

            {mealEntries.map((entry) => (
              <View key={entry.id} style={styles.entryRow}>
                <Pressable onPress={() => setEditing(entry)} style={styles.entryInfo} accessibilityLabel={`Edit ${entry.foodItem.name}`}>
                  <Text style={styles.entryName}>{entry.foodItem.name}</Text>
                  <Text style={styles.entryMeta}>
                    {entry.servings !== 1 ? `${Math.round(entry.servings * 100) / 100}x ` : ''}
                    {Math.round(entry.foodItem.calories * entry.servings)} kcal &middot;{' '}
                    P:{Math.round(entry.foodItem.protein * entry.servings)}g{' '}
                    C:{Math.round(entry.foodItem.carbs * entry.servings)}g{' '}
                    F:{Math.round(entry.foodItem.fat * entry.servings)}g
                  </Text>
                </Pressable>
                <Pressable onPress={() => remove(entry.id, entry.foodItem.name)} accessibilityLabel={`Remove ${entry.foodItem.name}`}>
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
            <Pressable key={ml} onPress={() => drink(ml)} haptic="medium" style={({ pressed }) => [styles.waterQuickBtn, pressed && { opacity: 0.7 }]}>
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
              <Text style={styles.suggestTitle}>Fits your targets</Text>
            </View>
            <Text style={styles.suggestSub}>{remainingCals} kcal left</Text>
          </View>
          <Text style={styles.suggestHint}>
            Need {Math.round(remainingProtein)}g protein, {Math.round(remainingCarbs)}g carbs, {Math.round(remainingFat)}g fat
          </Text>
          {mealSuggestions.map((food) => (
            <Pressable
              key={food.id}
              onPress={() => handleAddFood(food, mealForNow())}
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

      <View style={{ height: 90 }} />

      <EditEntry entry={editing} onClose={() => setEditing(null)} />
      <FoodPreferences visible={showPrefs} onClose={() => setShowPrefs(false)} />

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
          onSave={(food, meal) => {
            handleAddFood(food, meal);
            setShowManual(false);
          }}
        />
      )}

      {/* Water Details Modal */}
      <Sheet visible={showWaterModal} onClose={() => setShowWaterModal(false)} title="Water intake">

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
                <Pressable key={ml} onPress={() => drink(ml)} haptic="medium" style={({ pressed }) => [styles.waterQuickBtn, pressed && { opacity: 0.7 }]}>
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
                  const ml = Math.round(parseNum(customWater));
                  if (ml > 0) { drink(ml); setCustomWater(''); }
                }}
                style={{ backgroundColor: colors.brand.blue, borderRadius: radius.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg }}
              >
                <Text style={{ color: '#fff', fontWeight: fontWeight.bold }}>Add</Text>
              </Pressable>
            </View>

            {todayWaterEntries.length > 0 && (
              <>
                <Text style={{ fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.text.secondary, marginTop: spacing.xl, marginBottom: spacing.sm }}>
                  Log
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
      </Sheet>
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
  const [servings, setServings] = useState<Record<string, number>>({});
  const customFoods = useStore((s) => s.customFoods);
  const [category, setCategory] = useState<string>('All');

  const [failed, setFailed] = useState(false);
  const latestQuery = useRef('');

  const handleSearch = async () => {
    const q = query.trim();
    if (!q || tab === 'local') return;
    await searchOnline(q);
  };

  const searchOnline = async (q: string) => {
    latestQuery.current = q;
    setSearching(true);
    setFailed(false);
    const found = await searchUSDA(q);
    if (latestQuery.current !== q) return;
    setSearching(false);
    setFailed(found === null);
    setResults(found ?? []);
  };

  const getLocalResults = () => {
    let foods = category === 'All' ? [...customFoods, ...commonFoods]
      : category === 'My Foods' ? customFoods : getFoodsByCategory(category);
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
    <Sheet visible={visible} onClose={onClose} title={`Add to ${mealType}`} tall>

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
              onPress={() => { setTab('search'); if (query.trim()) searchOnline(query.trim()); }}
              style={[styles.tab, tab === 'search' && styles.tabActive]}
            >
              <Text style={[styles.tabText, tab === 'search' && styles.tabTextActive]}>Online search</Text>
            </Pressable>
          </View>

          {tab === 'local' && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ flexGrow: 0, flexShrink: 0, height: 36 }}
              contentContainerStyle={styles.categoryRow}
            >
              {(customFoods.length ? ['All', 'My Foods', ...FOOD_CATEGORIES.slice(1)] : [...FOOD_CATEGORIES]).map((cat) => {
                const isActive = category === cat;
                const count = cat === 'All' ? commonFoods.length + customFoods.length
                  : cat === 'My Foods' ? customFoods.length : getFoodsByCategory(cat).length;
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

          <ScrollView style={styles.foodList} keyboardShouldPersistTaps="handled">
            {(tab === 'local' ? localResults : results).map((food) => (
              <Pressable
                key={food.id}
                onPress={() => onSelect(food, mealType, servings[food.id] || 1)}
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
                  <NumberInput
                    style={styles.servingField} accessibilityLabel="Servings"
                    value={servings[food.id] ?? 1} onChange={(n) => setServings({ ...servings, [food.id]: n })}
                  />
                  <Ionicons name="add-circle" size={24} color={colors.accent.green} />
                </View>
              </Pressable>
            ))}
            {tab === 'local' && localResults.length === 0 && (
              <Text style={styles.emptyText}>No foods found. Try a different search or category.</Text>
            )}
            {tab === 'search' && results.length === 0 && !searching && (
              <Text style={styles.emptyText}>
                {failed ? 'Online search is unavailable right now. Try again in a while, or use Manual Entry.'
                  : latestQuery.current ? 'No results. Try a different word.' : 'Type a food and press search on your keyboard.'}
              </Text>
            )}
            {searching && <Text style={styles.emptyText}>Searching...</Text>}
          </ScrollView>
    </Sheet>
  );
}

function ManualEntryModal({ visible, onClose, onSave }: {
  visible: boolean; onClose: () => void; onSave: (food: FoodItem, meal: MealType) => void;
}) {
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [meal, setMeal] = useState<MealType>(mealForNow());
  const addCustomFood = useStore((s) => s.addCustomFood);

  const handleSave = () => {
    if (!name.trim() || !parseNum(calories)) { haptics.error(); toast('Add a name and calories first'); return; }
    const food: FoodItem = {
      id: 'custom_' + Date.now(),
      name: name.trim(),
      servingSize: 1,
      servingUnit: 'serving',
      calories: parseNum(calories),
      protein: parseNum(protein),
      carbs: parseNum(carbs),
      fat: parseNum(fat),
      isCustom: true,
    };
    addCustomFood(food);
    onSave(food, meal);
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Manual entry">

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

          <View style={styles.mealChips}>
            {MEALS.map((m) => (
              <Pressable key={m.key} haptic="select" onPress={() => setMeal(m.key)} style={[styles.categoryChip, meal === m.key && styles.categoryChipActive]}>
                <Text style={[styles.categoryText, meal === m.key && styles.categoryTextActive]}>{m.label}</Text>
              </Pressable>
            ))}
          </View>
          <Button title="Add food" size="lg" onPress={handleSave} fullWidth style={{ marginTop: spacing.lg }} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  tell: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.bg.card, borderRadius: radius.xl, padding: spacing.sm, paddingLeft: spacing.lg, marginBottom: spacing.lg, borderWidth: 1, borderColor: colors.accent.green },
  tellText: { flex: 1, color: colors.text.secondary, fontSize: fontSize.lg },
  tellBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.accent.green, alignItems: 'center', justifyContent: 'center' },
  container: { flex: 1, backgroundColor: colors.bg.primary },
  content: { padding: spacing.lg, paddingTop: 60 },
  screenTitle: { flex: 1,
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
  nudge: { marginBottom: spacing.lg },
  nudgeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  nudgeText: { flex: 1, color: colors.text.primary, fontSize: fontSize.md, lineHeight: 21 },
  nudgeAdd: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.accent.greenBg },
  nudgeFood: { flex: 1, color: colors.accent.greenLight, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  dayRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: -spacing.md, marginBottom: spacing.lg },
  dayBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.bg.card, alignItems: 'center', justifyContent: 'center' },
  dayText: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  mealChips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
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
