import React, { useEffect, useRef, useState } from 'react';
import { Image, Keyboard, KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Appear, Button, Card, Pressable } from '../../components/ui';
import { MealPicker } from '../../components/food/MealPicker';
import { PlateSetup } from '../../components/food/PlateSetup';
import { analysePlate, getPlateKey, PlateError } from '../../lib/api/plate';
import { dayFromLink, relativeDay, useToday } from '../../lib/dates';
import { toast } from '../../lib/feedback';
import { foodWarning } from '../../lib/foodFacts';
import { amountText, Heard, understandMeal } from '../../lib/foodText';
import { haptics } from '../../lib/haptics';
import { MEALS, mealForNow } from '../../lib/meals';
import { PlatePhoto, takePlatePhoto } from '../../lib/platePhoto';
import { useStore } from '../../lib/store';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';
import { MealType } from '../../lib/types';
import { native } from '../../native';

const ERRORS: Record<PlateError, string> = {
  'no-key': 'Photo reading needs a free Google key first.',
  'bad-key': 'Google didn\'t accept your key. Check it and paste it again.',
  busy: 'You\'ve used today\'s free photo readings, or Google is busy. Try later, or type what you ate.',
  offline: 'No internet. You can still type what you ate.',
  'no-food': 'I couldn\'t find any food there. Try a clearer photo, or type it.',
  failed: 'Something went wrong while reading that. Try again, or type it.',
};
const EXAMPLES = ['2 roti, dal and dahi', 'Masala dosa and filter coffee', 'Do anda aur 2 toast'];

/** Steps that suit the unit: whole pieces by one, grams by fifty. */
const stepFor = (h: Heard) => (h.unit === 'g' || h.unit === 'ml' ? 50 : h.count >= 2 || h.unit === 'piece' ? 1 : 0.5);

export default function LogFood() {
  const insets = useSafeAreaInsets();
  const today = useToday();
  const params = useLocalSearchParams<{ mode?: string; date?: string; meal?: string }>();
  const date = dayFromLink(params.date);
  const profile = useStore((s) => s.profile);
  const customFoods = useStore((s) => s.customFoods);
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState<PlatePhoto | null>(null);
  const [items, setItems] = useState<Heard[]>([]);
  const [unknown, setUnknown] = useState<string[]>([]);
  const [meal, setMeal] = useState<MealType>(MEALS.find((m) => m.key === params.meal)?.key ?? mealForNow());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<PlateError | null>(null);
  const [setup, setSetup] = useState(false);
  const [hasKey, setHasKey] = useState(false);
  const run = useRef(0);

  useEffect(() => { getPlateKey().then((k) => setHasKey(!!k)); }, [setup]);

  const totals = items.reduce((t, i) => ({
    kcal: t.kcal + i.food.calories * i.servings, protein: t.protein + i.food.protein * i.servings,
    carbs: t.carbs + i.food.carbs * i.servings, fat: t.fat + i.food.fat * i.servings,
  }), { kcal: 0, protein: 0, carbs: 0, fat: 0 });

  const askGoogle = async (said: string, picture: PlatePhoto | null) => {
    const mine = ++run.current;
    setBusy(true); setError(null);
    const result = await analysePlate({ text: said, jpeg: picture?.jpeg });
    if (run.current !== mine) return;
    setBusy(false);
    if (result.error) { haptics.error(); setError(result.error); if (result.error === 'no-key') setSetup(true); return; }
    haptics.success();
    setItems(result.items); setUnknown([]);
  };

  const workOut = (said = text, picture = photo) => {
    Keyboard.dismiss();
    setError(null);
    if (picture) { askGoogle(said, picture); return; }
    if (!said.trim()) { haptics.error(); toast('Say, snap or type something first'); return; }
    const result = understandMeal(said, customFoods);
    setItems(result.items); setUnknown(result.unknown);
    if (result.items.length) haptics.success(); else haptics.error();
  };

  const listen = async () => {
    haptics.medium();
    try {
      const heard = await native!.listen('What did you eat?', 'en-IN');
      if (!heard) return;
      const said = text.trim() ? `${text.trim()}, ${heard}` : heard;
      setText(said);
      workOut(said);
    } catch { toast('This phone has no voice typing. Use the mic on your keyboard.'); }
  };

  const snap = async (from: 'camera' | 'gallery') => {
    haptics.medium();
    if (!(await getPlateKey())) { setSetup(true); return; }
    try {
      const taken = await takePlatePhoto(from);
      if (taken === 'denied') { toast('Allow the camera for GoFit in your phone\'s settings'); return; }
      if (!taken) return;
      setPhoto(taken);
      workOut(text, taken);
    } catch { toast('Couldn\'t open that photo'); }
  };

  useEffect(() => {
    // Wait for the screen to finish sliding in before another window covers it.
    const t = setTimeout(() => {
      if (params.mode === 'voice' && native) listen();
      if (params.mode === 'photo') snap('camera');
    }, 450);
    return () => { clearTimeout(t); run.current++; };
  }, []);

  const change = (index: number, by: number) => {
    setItems(items.flatMap((h, i) => {
      if (i !== index) return [h];
      const count = Math.round((h.count + by) * 100) / 100;
      return count <= 0 ? [] : [{ ...h, count, servings: (h.servings / h.count) * count, exact: true }];
    }));
  };

  const save = () => {
    const time = new Date().toISOString();
    const ids = useStore.getState().addMeals(items.map((i) => ({ foodItem: i.food, servings: i.servings, mealType: meal, date, time })));
    haptics.celebrate();
    close();
    toast(`${Math.round(totals.kcal)} kcal added to ${meal}`, { label: 'Undo', onPress: () => ids.forEach((id) => useStore.getState().removeMealEntry(date, id)) });
  };
  const close = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/nutrition'));

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable onPress={close} style={styles.iconBtn} accessibilityLabel="Back"><Ionicons name="arrow-back" size={22} color={colors.text.primary} /></Pressable>
        <Text style={styles.headerText}>{date === today ? 'Log food' : `Log food, ${relativeDay(date, today)}`}</Text>
        <View style={styles.iconBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>What did you eat?</Text>
        <View style={styles.box}>
          <TextInput
            style={styles.input} value={text} onChangeText={setText} multiline maxLength={500} submitBehavior="blurAndSubmit" returnKeyType="done"
            onSubmitEditing={() => workOut()} placeholder="2 roti, ek katori dal and salad" placeholderTextColor={colors.text.muted} accessibilityLabel="What did you eat?"
          />
          {photo && (
            <View style={styles.photoRow}>
              <Image source={{ uri: photo.uri }} style={styles.photo} accessibilityLabel="Your plate" />
              <Pressable onPress={() => { run.current++; setBusy(false); setPhoto(null); }} style={styles.removePhoto} accessibilityLabel="Remove photo"><Ionicons name="close" size={16} color="#fff" /></Pressable>
              <Text style={styles.photoHint}>Add a detail above, like "less oil", to make it sharper.</Text>
            </View>
          )}
          <View style={styles.tools}>
            {!!native && <Tool icon="mic" label="Speak" onPress={listen} />}
            <Tool icon="camera" label="Photo" onPress={() => snap('camera')} />
            <Tool icon="images" label="Gallery" onPress={() => snap('gallery')} />
          </View>
        </View>
        <Button title={busy ? 'Looking at your food...' : 'Work it out'} loading={busy} size="lg" onPress={() => workOut()} fullWidth style={{ marginTop: spacing.md }} />

        {error && (
          <View style={styles.problem}>
            <Text style={styles.problemText}>{ERRORS[error]}</Text>
            {(error === 'no-key' || error === 'bad-key') && <Pressable onPress={() => setSetup(true)}><Text style={styles.link}>Set up photo reading</Text></Pressable>}
          </View>
        )}

        {unknown.length > 0 && !busy && (
          <View style={styles.problem}>
            <Text style={styles.problemText}>I don't know {unknown.map((u) => `"${u}"`).join(' or ')} yet{items.length ? ', so it isn\'t counted below' : ''}.</Text>
            <Pressable onPress={() => (hasKey ? askGoogle(text, photo) : setSetup(true))}><Text style={styles.link}>{hasKey ? 'Ask Google to estimate it' : 'Turn on smart estimates, free'}</Text></Pressable>
          </View>
        )}

        {!items.length && !unknown.length && !error && !busy && (
          <View style={styles.examples}>
            <Text style={styles.small}>Try</Text>
            {EXAMPLES.map((e) => <Pressable key={e} haptic="select" onPress={() => { setText(e); workOut(e, null); }} style={styles.example}><Text style={styles.exampleText}>{e}</Text></Pressable>)}
          </View>
        )}

        {items.length > 0 && !busy && (
          <Appear>
            <Text style={styles.section}>Does this look right?</Text>
            <Card>
              {items.map((h, i) => {
                const warning = foodWarning(h.food, profile);
                return (
                  <View key={h.food.id + h.unit} style={[styles.item, i > 0 && styles.itemLine]}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.name}>{h.food.name.replace(/ \(\d.*?\)| \(.*piece.*\)/, '')}</Text>
                      <Text style={styles.small}>{Math.round(h.food.calories * h.servings)} kcal, {Math.round(h.food.protein * h.servings)} g protein</Text>
                      {warning && <Text style={styles.warning}><Ionicons name="warning" size={12} color={colors.status.warning} /> {warning}</Text>}
                    </View>
                    <Pressable haptic="select" onPress={() => change(i, -stepFor(h))} style={styles.step} accessibilityLabel={`Less ${h.food.name}`}><Ionicons name={h.count <= stepFor(h) ? 'trash' : 'remove'} size={17} color={colors.text.primary} /></Pressable>
                    <Text style={styles.amount}>{amountText(h.count, h.unit)}</Text>
                    <Pressable haptic="select" onPress={() => change(i, stepFor(h))} style={styles.step} accessibilityLabel={`More ${h.food.name}`}><Ionicons name="add" size={17} color={colors.text.primary} /></Pressable>
                  </View>
                );
              })}
              <View style={styles.totals}>
                <Text style={styles.kcal}>{Math.round(totals.kcal)} kcal</Text>
                <Text style={styles.small}>{Math.round(totals.protein)} g protein, {Math.round(totals.carbs)} g carbs, {Math.round(totals.fat)} g fat</Text>
              </View>
            </Card>
            <View style={{ marginTop: spacing.lg }}>
              <MealPicker value={meal} onChange={setMeal} />
            </View>
            <Button title={`Add to ${meal}`} size="lg" onPress={save} fullWidth style={{ marginTop: spacing.lg }} />
            <Text style={styles.note}>These are estimates from usual recipes and portions.{profile.allergies?.length ? ' If you have an allergy, always check the real ingredients.' : ''}</Text>
          </Appear>
        )}
        <View style={{ height: insets.bottom + spacing.xxl }} />
      </ScrollView>
      <PlateSetup visible={setup} onClose={() => setSetup(false)} />
    </KeyboardAvoidingView>
  );
}

function Tool({ icon, label, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.tool} accessibilityLabel={label}>
      <Ionicons name={icon} size={20} color={colors.accent.greenLight} />
      <Text style={styles.toolText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg.primary },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  headerText: { color: colors.text.primary, fontSize: fontSize.lg, fontWeight: fontWeight.semibold },
  iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.lg },
  title: { color: colors.text.primary, fontSize: 30, fontWeight: fontWeight.bold, marginBottom: spacing.lg },
  box: { backgroundColor: colors.bg.card, borderRadius: radius.xl, padding: spacing.lg },
  input: { color: colors.text.primary, fontSize: fontSize.lg, lineHeight: 26, minHeight: 84, textAlignVertical: 'top' },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  photo: { width: 84, height: 84, borderRadius: radius.md },
  removePhoto: { position: 'absolute', left: 64, top: -8, width: 28, height: 28, borderRadius: 14, backgroundColor: '#000C', alignItems: 'center', justifyContent: 'center' },
  photoHint: { flex: 1, color: colors.text.secondary, fontSize: fontSize.sm, lineHeight: 19 },
  tools: { flexDirection: 'row', gap: spacing.sm },
  tool: { flex: 1, height: 48, borderRadius: radius.md, backgroundColor: colors.bg.elevated, flexDirection: 'row', gap: spacing.sm, alignItems: 'center', justifyContent: 'center' },
  toolText: { color: colors.text.primary, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  problem: { marginTop: spacing.lg, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: 'rgba(245,158,11,0.12)' },
  problemText: { color: colors.text.primary, fontSize: fontSize.md, lineHeight: 21 },
  link: { color: colors.accent.greenLight, fontSize: fontSize.md, fontWeight: fontWeight.semibold, paddingTop: spacing.md },
  examples: { marginTop: spacing.xl, gap: spacing.sm, alignItems: 'flex-start' },
  example: { backgroundColor: colors.bg.card, borderRadius: radius.full, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  exampleText: { color: colors.text.primary, fontSize: fontSize.sm },
  section: { color: colors.text.primary, fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginTop: spacing.xl, marginBottom: spacing.md },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  itemLine: { borderTopWidth: 1, borderTopColor: colors.border.subtle },
  name: { color: colors.text.primary, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  small: { color: colors.text.secondary, fontSize: fontSize.sm, marginTop: 2 },
  warning: { color: colors.status.warning, fontSize: fontSize.sm, marginTop: 4 },
  step: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.bg.elevated, alignItems: 'center', justifyContent: 'center' },
  amount: { color: colors.text.primary, fontSize: fontSize.sm, fontWeight: fontWeight.semibold, minWidth: 66, textAlign: 'center' },
  totals: { borderTopWidth: 1, borderTopColor: colors.border.default, paddingTop: spacing.md },
  kcal: { color: colors.accent.greenLight, fontSize: 26, fontWeight: fontWeight.bold },
  note: { color: colors.text.muted, fontSize: fontSize.sm, lineHeight: 19, textAlign: 'center', marginTop: spacing.lg },
});
