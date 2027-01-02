import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { addMonths } from 'date-fns/addMonths';
import { endOfMonth } from 'date-fns/endOfMonth';
import { format } from 'date-fns/format';
import { startOfMonth } from 'date-fns/startOfMonth';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Appear, Button, Card, Pressable } from '../../components/ui';
import { dayKey, parseDay, shiftDay, useToday } from '../../lib/dates';
import { buildPersona, dayKcal, dayLevel, PERSONA_MIN_DAYS } from '../../lib/persona';
import { useStore } from '../../lib/store';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';

export default function FoodStory() {
  const insets = useSafeAreaInsets();
  const today = useToday();
  const meals = useStore((s) => s.meals);
  const profile = useStore((s) => s.profile);
  const [back, setBack] = useState(0);
  const persona = useMemo(() => buildPersona(meals, profile, today), [meals, profile, today]);

  const first = startOfMonth(addMonths(parseDay(today), -back));
  const lead = (first.getDay() + 6) % 7;
  const cells = [...Array(lead).fill(null), ...Array.from({ length: endOfMonth(first).getDate() }, (_, i) => shiftDay(dayKey(first), i))];
  while (cells.length % 7) cells.push(null);
  const logged = cells.filter((d) => d && meals[d]?.length).length;
  const close = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/nutrition'));
  const openDay = (day: string) => { useStore.setState({ foodDay: day }); close(); };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable onPress={close} style={styles.iconBtn} accessibilityLabel="Back"><Ionicons name="arrow-back" size={22} color={colors.text.primary} /></Pressable>
        <Text style={styles.headerText}>Your food story</Text>
        <View style={styles.iconBtn} />
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.xxl }}>
        <Appear>
          <LinearGradient colors={['#4A2A0A', '#2A1C10', colors.bg.card]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
            <Text style={styles.kicker}>{persona.ready ? `Your last ${persona.days} logged days` : 'Food persona'}</Text>
            <Text style={styles.name}>{persona.ready ? persona.name : 'Who are you at the table?'}</Text>
            <Text style={styles.about}>{persona.ready ? persona.about : `Log food on ${PERSONA_MIN_DAYS} days and I'll show you your tastes, your habits and the one thing worth changing.`}</Text>
            {!persona.ready && (
              <>
                <View style={styles.dots}>{Array.from({ length: PERSONA_MIN_DAYS }, (_, i) => <View key={i} style={[styles.dot, i < persona.days && { backgroundColor: colors.status.warning }]} />)}</View>
                <Button title="Log food" onPress={() => router.push('/food/log')} style={{ marginTop: spacing.lg }} />
              </>
            )}
          </LinearGradient>
        </Appear>

        {persona.ready && (
          <>
            <Appear index={1}>
              <Card style={styles.card}>
                <Text style={styles.section}>One thing to try</Text>
                <Text style={styles.body}>{persona.next}</Text>
              </Card>
            </Appear>
            <Appear index={2}>
              <Card style={styles.card}>
                <Text style={styles.section}>Your tastes</Text>
                {persona.tastes.filter((t) => t.share > 0).map((t) => (
                  <View key={t.taste} style={styles.taste} accessible accessibilityLabel={`${t.taste}, ${t.share} percent of your food`}>
                    <Text style={styles.tasteName}>{t.taste[0].toUpperCase() + t.taste.slice(1)}</Text>
                    <View style={styles.track}><View style={[styles.fill, { width: `${Math.max(3, t.share)}%` }]} /></View>
                    <Text style={styles.share}>{t.share}%</Text>
                  </View>
                ))}
                <Text style={styles.small}>Share of the foods you logged. One food can have several tastes.</Text>
              </Card>
            </Appear>
            <Appear index={3}>
              <Card style={styles.card}>
                <Text style={styles.section}>Your habits</Text>
                {persona.habits.map((h) => (
                  <View key={h.text} style={styles.habit}><Ionicons name={h.icon as keyof typeof Ionicons.glyphMap} size={18} color={colors.status.warning} /><Text style={styles.body}>{h.text}</Text></View>
                ))}
              </Card>
            </Appear>
            {persona.nutrition.length > 0 && (
              <View style={styles.grid}>
                {persona.nutrition.map((n) => (
                  <View key={n.label} style={styles.cell}>
                    <Card style={{ height: '100%' }}>
                      <View style={styles.habit}><Text style={[styles.small, { flex: 1 }]}>{n.label}</Text>{n.good && <Ionicons name="checkmark-circle" size={16} color={colors.accent.green} />}</View>
                      <Text style={styles.value}>{n.value}</Text>
                      <Text style={styles.small}>{n.note}</Text>
                    </Card>
                  </View>
                ))}
              </View>
            )}
          </>
        )}

        <Card style={styles.card}>
          <View style={styles.month}>
            <Pressable haptic="select" onPress={() => setBack(back + 1)} style={styles.iconBtn} accessibilityLabel="Previous month"><Ionicons name="chevron-back" size={20} color={colors.text.primary} /></Pressable>
            <Text style={styles.headerText}>{format(first, 'MMMM yyyy')}</Text>
            <Pressable haptic="select" disabled={!back} onPress={() => setBack(back - 1)} style={[styles.iconBtn, !back && { opacity: 0.3 }]} accessibilityLabel="Next month"><Ionicons name="chevron-forward" size={20} color={colors.text.primary} /></Pressable>
          </View>
          <View style={styles.week}>{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <Text key={i} style={styles.weekday}>{d}</Text>)}</View>
          {Array.from({ length: cells.length / 7 }, (_, w) => (
            <View key={w} style={styles.week}>
              {cells.slice(w * 7, w * 7 + 7).map((day, i) => {
                if (!day) return <View key={i} style={styles.day} />;
                const level = dayLevel(meals[day], profile.calorieTarget);
                const label = `${format(parseDay(day), 'd MMMM')}, ${level === 'none' ? 'nothing logged' : `${Math.round(dayKcal(meals[day]))} kcal`}`;
                return (
                  <Pressable key={i} disabled={day > today} onPress={() => openDay(day)} style={styles.day} accessibilityLabel={label}>
                    <View style={[styles.disc, LOOK[level], day === today && styles.today]}>
                      <Text style={[styles.dayText, level === 'on' && { color: colors.text.inverse }, level === 'over' && { color: '#09090B' }, day > today && { opacity: 0.3 }]}>{Number(day.slice(8))}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
          <View style={styles.legend}>
            {([['under', 'Under'], ['on', 'On target'], ['over', 'Over']] as const).map(([k, l]) => <View key={k} style={styles.key}><View style={[styles.swatch, LOOK[k]]} /><Text style={styles.small}>{l}</Text></View>)}
          </View>
          <Text style={[styles.small, { textAlign: 'center' }]}>{logged} {logged === 1 ? 'day' : 'days'} logged. Tap a day to see it.</Text>
        </Card>

        {persona.favourites.length > 0 && (
          <Card style={styles.card}>
            <Text style={styles.section}>What you eat most</Text>
            {persona.favourites.map((f) => <View key={f.name} style={styles.fav}><Text style={[styles.body, { flex: 1 }]}>{f.name}</Text><Text style={styles.share}>{f.times} {f.times === 1 ? 'time' : 'times'}</Text></View>)}
          </Card>
        )}
      </ScrollView>
    </View>
  );
}

const LOOK = {
  none: {}, under: { borderWidth: 2, borderColor: colors.brand.blue },
  on: { backgroundColor: colors.accent.green }, over: { backgroundColor: colors.status.warning },
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg.primary },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  headerText: { color: colors.text.primary, fontSize: fontSize.lg, fontWeight: fontWeight.semibold },
  iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  hero: { borderRadius: radius.xl, padding: spacing.xl, marginBottom: spacing.lg },
  kicker: { color: '#FCD34D', fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  name: { color: '#fff', fontSize: 32, lineHeight: 38, fontWeight: fontWeight.bold, marginTop: spacing.sm },
  about: { color: '#E7D9C8', fontSize: fontSize.md, lineHeight: 22, marginTop: spacing.sm },
  dots: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  dot: { flex: 1, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.15)' },
  card: { marginBottom: spacing.lg },
  section: { color: colors.text.primary, fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginBottom: spacing.md },
  body: { flexShrink: 1, color: colors.text.primary, fontSize: fontSize.md, lineHeight: 21 },
  small: { color: colors.text.secondary, fontSize: fontSize.sm, lineHeight: 19 },
  taste: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  tasteName: { width: 62, color: colors.text.primary, fontSize: fontSize.sm },
  track: { flex: 1, height: 10, borderRadius: 5, backgroundColor: colors.bg.elevated, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5, backgroundColor: colors.status.warning },
  share: { minWidth: 38, textAlign: 'right', color: colors.text.secondary, fontSize: fontSize.sm, fontVariant: ['tabular-nums'] },
  habit: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -5, marginBottom: spacing.lg - 5 },
  cell: { width: '50%', padding: 5 },
  value: { color: colors.text.primary, fontSize: 24, fontWeight: fontWeight.bold },
  month: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', color: colors.text.muted, fontSize: fontSize.sm, paddingVertical: spacing.xs },
  day: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' },
  disc: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  today: { borderWidth: 2, borderColor: '#fff' },
  dayText: { color: colors.text.primary, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xl, marginVertical: spacing.md },
  key: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  swatch: { width: 14, height: 14, borderRadius: 7 },
  fav: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
});
