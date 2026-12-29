import { handleFix } from './runCues';
import { useStore } from './store';

export type TrackingProblem = 'denied' | 'approximate' | 'services-off';

let watchId: number | null = null;

export async function prepareTracking(): Promise<TrackingProblem | null> {
  if (!('geolocation' in navigator)) return 'services-off';
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      () => resolve(null),
      (e) => resolve(e.code === e.PERMISSION_DENIED ? 'denied' : null),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  });
}

export async function startTracking(): Promise<void> {
  if (watchId !== null) return;
  watchId = navigator.geolocation.watchPosition(({ coords, timestamp }) => handleFix({
    latitude: coords.latitude, longitude: coords.longitude, timestamp,
    altitude: coords.altitude ?? undefined, accuracy: coords.accuracy, speed: coords.speed ?? undefined,
  }), () => {}, { enableHighAccuracy: true });
}

export async function stopTracking(): Promise<void> {
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  watchId = null;
  useStore.setState({ gpsAccuracy: null });
}

export async function locateMe(): Promise<{ latitude: number; longitude: number } | null> {
  const status = await navigator.permissions?.query({ name: 'geolocation' }).catch(() => null);
  if (status?.state !== 'granted') return null;
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(({ coords }) => resolve(coords), () => resolve(null), { timeout: 8000 });
  });
}
