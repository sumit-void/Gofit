import { PermissionsAndroid, Platform } from 'react-native';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { native } from '../native';
import { handleFix } from './runCues';
import { useStore } from './store';

export type TrackingProblem = 'denied' | 'approximate' | 'services-off';

const TASK = 'gofit-run-tracking';
let watcher: Location.LocationSubscription | null = null;

const onLocation = ({ coords, timestamp }: Location.LocationObject) => handleFix({
  latitude: coords.latitude, longitude: coords.longitude, timestamp,
  altitude: coords.altitude ?? undefined, accuracy: coords.accuracy ?? undefined, speed: coords.speed ?? undefined,
});

TaskManager.defineTask<{ locations: Location.LocationObject[] }>(TASK, async ({ data, error }) => {
  if (!error) data.locations.forEach(onLocation);
});

export async function prepareTracking(onFoot = true): Promise<TrackingProblem | null> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) return 'denied';
  if (permission.android?.accuracy === 'coarse') return 'approximate';
  if (!(await Location.hasServicesEnabledAsync())) {
    try {
      await Location.enableNetworkProviderAsync();
    } catch {
      return 'services-off';
    }
  }
  if (Platform.OS === 'android' && Platform.Version >= 33) {
    await PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS');
  }
  // Footsteps are how a run is told apart from a train. Saying no only makes that check weaker.
  if (native && onFoot && Platform.OS === 'android' && Platform.Version >= 29 && useStore.getState().runSettings.rideCheck) {
    await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION);
  }
  return null;
}

export async function startTracking(): Promise<void> {
  try { native?.startMotion(); } catch { /* the speed check still works */ }
  if (watcher || (await Location.hasStartedLocationUpdatesAsync(TASK))) return;
  const options = { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 0 };
  try {
    await Location.startLocationUpdatesAsync(TASK, {
      ...options,
      showsBackgroundLocationIndicator: true,
      activityType: Location.ActivityType.Fitness,
      foregroundService: {
        notificationTitle: 'GoFit is recording',
        notificationBody: 'Your activity is being tracked. Tap to open.',
        notificationColor: '#3B82F6',
        killServiceOnDestroy: true,
      },
    });
  } catch {
    watcher = await Location.watchPositionAsync(options, onLocation);
  }
}

export async function stopTracking(): Promise<void> {
  native?.stopMotion();
  watcher?.remove();
  watcher = null;
  useStore.setState({ gpsAccuracy: null });
  if (await Location.hasStartedLocationUpdatesAsync(TASK)) await Location.stopLocationUpdatesAsync(TASK);
}

/** Current position for the map before a run. Never triggers a permission prompt. */
export async function locateMe(): Promise<{ latitude: number; longitude: number } | null> {
  if (!(await Location.getForegroundPermissionsAsync()).granted) return null;
  const known = await Location.getLastKnownPositionAsync({ maxAge: 120000 });
  return (known ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }))).coords;
}
