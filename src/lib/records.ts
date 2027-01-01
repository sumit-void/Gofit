/*
 * A little quicker than the fastest anyone has run. Anything beyond it was a vehicle or bad GPS.
 * The margin leaves room for the world record to fall.
 */
const LIMITS: [km: number, seconds: number][] = [[1, 127], [5, 732], [10, 1524], [21.0975, 3290], [42.195, 6950]];

export function humanlyPossible(km: number, seconds: number): boolean {
  if (km <= 0 || seconds <= 0) return false;
  // Longer runs can't be held faster than the nearest shorter record distance.
  const [d, s] = [...LIMITS].reverse().find(([limit]) => km >= limit) ?? LIMITS[0];
  const pace = km < 1 ? 90 : s / d;
  return seconds / km >= pace;
}
