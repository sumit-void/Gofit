import { native } from '../native';
import { StepsAt } from './ride';

/** Reads the phone's own step sensor during a run. Null without the sensor, the permission, or on the web. */
export const stepsAt: StepsAt = (ms) => {
  try {
    const n = native?.stepsAt(ms) ?? -1;
    return n < 0 ? null : n;
  } catch { return null; }
};
