import { memo, useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStore } from '../../lib/store';
import { NumberInput, Pressable, SearchBar, Sheet } from '../ui';
import { commonFoods, getFoodsByCategory, FOOD_CATEGORIES } from '../../data/foods';
import { searchUSDA } from '../../lib/api/food';
import { FoodItem, MealType } from '../../lib/types';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';

const NONE: FoodItem[] = [];

export function FoodSearchModal({ visible, mealType, onClose, onSelect }: {
  visible: boolean; mealType: MealType;
  onClose: () => void; onSelect: (food: FoodItem, meal: MealType, servings: number) => void;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<FoodItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [tab, setTab] = useState<'local' | 'search'>('local');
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

  const local = useMemo(() => {
    const foods = category === 'All' ? [...customFoods, ...commonFoods]
      : category === 'My Foods' ? customFoods : getFoodsByCategory(category);
    const q = query.toLowerCase();
    return q ? foods.filter((f) => f.name.toLowerCase().includes(q) || f.brand?.toLowerCase().includes(q)) : foods;
  }, [category, customFoods, query]);

  const shown = tab === 'local' ? local : searching ? NONE : results;
  const emptyText = tab === 'local' ? 'No foods found. Try a different search or category.'
    : searching ? 'Searching...'
    : failed ? 'Online search is unavailable right now. Try again in a while, or use Manual Entry.'
    : latestQuery.current ? 'No results. Try a different word.' : 'Type a food and press search on your keyboard.';

  // Kept in a ref so that typing doesn't redraw every row.
  const select = useRef(onSelect);
  select.current = onSelect;
  const add = useCallback((food: FoodItem, servings: number) => select.current(food, mealType, servings), [mealType]);

  return (
    <Sheet visible={visible} onClose={onClose} title={`Add to ${mealType}`} tall>

          <SearchBar
            value={query}
            onChangeText={setQuery}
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

          <FlatList
            style={styles.foodList}
            data={shown}
            keyExtractor={(food) => food.id}
            renderItem={({ item }) => <FoodRow food={item} onAdd={add} />}
            initialNumToRender={12}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={<Text style={styles.emptyText}>{emptyText}</Text>}
          />
    </Sheet>
  );
}

const FoodRow = memo(function FoodRow({ food, onAdd }: { food: FoodItem; onAdd: (food: FoodItem, servings: number) => void }) {
  const [servings, setServings] = useState(1);
  return (
    <Pressable
      onPress={() => onAdd(food, servings || 1)}
      style={({ pressed }) => [styles.foodItem, pressed && { backgroundColor: colors.bg.elevated }]}
    >
      <View style={styles.foodInfo}>
        <Text style={styles.foodName}>{food.name}</Text>
        <View style={styles.foodMetaRow}>
          {food.category && <Text style={styles.foodCategory}>{food.category}</Text>}
          {food.brand && <Text style={styles.foodBrand}>{food.brand}</Text>}
        </View>
        <Text style={styles.foodNutrients}>
          {food.calories} kcal &middot; P:{food.protein}g C:{food.carbs}g F:{food.fat}g
          <Text style={styles.foodServing}> per {food.servingSize}{food.servingUnit}</Text>
        </Text>
      </View>
      <View style={styles.servingInput}>
        <NumberInput style={styles.servingField} accessibilityLabel="Servings" value={servings} onChange={setServings} />
        <Ionicons name="add-circle" size={24} color={colors.accent.green} />
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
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
});
