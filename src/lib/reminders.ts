import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { dayKey } from './dates';
import { activities, planNudges } from './discipline';
import { learnHabits, planReminders, ReminderKind } from './schedule';
import { useStore } from './store';

const CHANNEL = 'gofit-reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export const currentHabits = () => {
  const s = useStore.getState();
  return learnHabits(s, dayKey(), s.prefs.firstDay);
};

export async function turnOnReminders(): Promise<boolean> {
  const { granted } = await Notifications.requestPermissionsAsync();
  if (!granted) return false;
  useStore.getState().updatePrefs({ reminders: 'on' });
  await scheduleReminders();
  return true;
}

export async function allowNotifications(): Promise<boolean> {
  return (await Notifications.requestPermissionsAsync()).granted;
}

let running = false;
let again = false;

/** Rebuilds the coming week. If the app isn't opened for a week, the reminders stop by themselves. */
export async function scheduleReminders(): Promise<void> {
  if (running) { again = true; return; }
  running = true;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    const s = useStore.getState();
    const { commitment, name } = s.profile;
    const learned = s.prefs.reminders === 'on';
    if (!learned && !commitment) return;
    if (!(await Notifications.getPermissionsAsync()).granted) return;
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Your routine', importance: Notifications.AndroidImportance.DEFAULT, vibrationPattern: [0, 200],
    });
    const nudges = commitment ? planNudges(commitment, activities(s.runs, s.workouts), name, { from: s.prefs.quietFrom, to: s.prefs.quietTo }, new Date()) : [];
    const usual = !learned ? [] : planReminders(currentHabits(), s, {
      meals: s.prefs.remindMeals, water: s.prefs.remindWater, training: s.prefs.remindTraining && !commitment,
      quietFrom: s.prefs.quietFrom, quietTo: s.prefs.quietTo,
    }, new Date());
    for (const r of [...nudges, ...usual].slice(0, 60)) {
      await Notifications.scheduleNotificationAsync({
        identifier: r.id,
        content: { title: r.title, body: r.body, data: { kind: r.kind } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: CHANNEL },
      });
    }
  } catch {
    // Notifications are blocked in system settings.
  } finally {
    running = false;
    if (again) { again = false; scheduleReminders(); }
  }
}

function open(kind?: ReminderKind) {
  if (kind === 'coach') router.navigate('/coach');
  else if (kind === 'run') router.navigate('/(tabs)/run');
  else if (kind === 'gym') router.navigate('/(tabs)/gym');
  else if (kind === 'water') router.navigate('/(tabs)');
  else if (kind) { useStore.setState({ foodRequested: true }); router.navigate('/(tabs)/nutrition'); }
}

export function startReminders(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const later = () => { clearTimeout(timer); timer = setTimeout(scheduleReminders, 3000); };
  later();
  const stop = useStore.subscribe((s, p) => {
    if (s.meals !== p.meals || s.waterEntries !== p.waterEntries || s.runs !== p.runs || s.workouts !== p.workouts || s.prefs !== p.prefs || s.profile.commitment !== p.profile.commitment) later();
  });
  const taps = Notifications.addNotificationResponseReceivedListener((r) => {
    Notifications.clearLastNotificationResponse();
    open(r.notification.request.content.data?.kind as ReminderKind | undefined);
  });
  const first = Notifications.getLastNotificationResponse();
  if (first) {
    Notifications.clearLastNotificationResponse();
    setTimeout(() => open(first.notification.request.content.data?.kind as ReminderKind | undefined), 300);
  }
  return () => { clearTimeout(timer); stop(); taps.remove(); };
}
