import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { CoachCard } from '../../components/coach/CoachCard';
import { TodayCard } from '../../components/home/TodayCard';
import { Prompts } from '../../components/home/Prompts';
import { GettingStarted } from '../../components/home/GettingStarted';
import { useStore } from '../../lib/store';
import { Appear, ModeSwitch, Pressable } from '../../components/ui';
import { colors, spacing, fontSize, fontWeight, radius } from '../../lib/theme';
import { format } from 'date-fns/format';
import { useToday } from '../../lib/dates';
import { mealTotals } from '../../lib/meals';
import { WaterCard } from '../../components/home/WaterCard';
import { WeekDots } from '../../components/home/WeekDots';
import { WeeklyGoal } from '../../components/home/WeeklyGoal';
import { WeekNumbers } from '../../components/home/WeekNumbers';
import { Challenges } from '../../components/home/Challenges';
import { RunningRecords, Badges, GymRecords } from '../../components/home/Records';
import { RecentWorkouts, RecentRuns } from '../../components/home/Recent';
import { LatestRunCard } from '../../components/home/LatestRunCard';

export default function Dashboard() {
  const profile = useStore((s) => s.profile);
  const streak = useStore((s) => s.streak.currentStreak);
  const latestRun = useStore((s) => s.runs[0]);
  const advanced = useStore((s) => s.runSettings.advanced);
  const today = useToday();
  const meals = useStore((s) => s.meals[today]);
  const water = useStore((s) => s.waterLog[today] ?? 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>
            {getGreeting()}, {profile.name.split(' ')[0]}
          </Text>
          <Text style={styles.date}>{format(new Date(), 'EEEE, MMM d')}</Text>
        </View>
        {streak > 0 && !profile.commitment && (
        <LinearGradient
          colors={[colors.accent.green, colors.accent.greenDark]}
          style={styles.streakBadge}
        >
          <Ionicons name="flame" size={16} color="#fff" />
          <Text style={styles.streakText}>{streak} day{streak > 1 ? 's' : ''}</Text>
        </LinearGradient>
        )}
      </View>

      <Appear index={0}><CoachCard /></Appear>
      <Appear index={0}><TodayCard today={today} kcal={mealTotals(meals ?? []).calories} water={water} /></Appear>
      <Appear index={1}><Prompts /></Appear>
      <Appear index={1}><GettingStarted /></Appear>
      <Appear index={2}>
        <WaterCard today={today} />
      </Appear>
      {!profile.commitment && (
      <Appear index={3}>
        <WeekDots />
      </Appear>
      )}

      {/* Latest Run Card (Strava-style) */}
      {latestRun && (
        <Pressable onPress={() => router.push('/(tabs)/run')}>
          <LatestRunCard run={latestRun} />
        </Pressable>
      )}

      <WeeklyGoal today={today} />

      {advanced && (<>
        <WeekNumbers today={today} />
      </>)}

      <Challenges today={today} />

      {advanced && (<>
      <RunningRecords />
      <Badges />
      <GymRecords />
      <RecentWorkouts />
      <RecentRuns />
      </>)}
      <ModeSwitch more="Show records, badges and weekly report" less="Show less" />
      <View style={{ height: 70 }} />

    </ScrollView>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.primary },
  content: { padding: spacing.lg, paddingTop: 60 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: spacing.xxl,
  },
  greeting: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, color: colors.text.primary },
  date: { fontSize: fontSize.md, color: colors.text.muted, marginTop: 2 },
  streakBadge: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    borderRadius: radius.full, gap: 4,
  },
  streakText: { color: '#fff', fontWeight: fontWeight.bold, fontSize: fontSize.md },
});
