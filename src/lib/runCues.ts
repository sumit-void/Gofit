import * as Speech from 'expo-speech';
import { haptics } from './haptics';
import { formatDuration, formatPace } from './calculators';
import { intervalAt } from './intervals';
import { activeSeconds, GpsFix } from './runEngine';
import { useStore } from './store';
import { RunSession } from './types';

export function speak(text: string) {
  if (useStore.getState().runSettings.audioCues) Speech.speak(text, { rate: 1 });
}

let interval = { run: '', index: -1 };

function intervalCue(run: RunSession, now: number) {
  if (!run.intervals || run.status !== 'active' || run.autoPausedAt) return;
  const state = intervalAt(run.intervals, activeSeconds(run, now));
  if (interval.run === run.id && interval.index === state.index) return;
  interval = { run: run.id, index: state.index };
  if (!state.step) { haptics.celebrate(); speak('Session complete. Great work.'); return; }
  if (state.step.type === 'run') haptics.start(); else haptics.pause();
  speak(`${state.step.label}, ${spokenTime(state.step.durationSeconds ?? 0)}`);
}

function spokenTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return [m && `${m} minute${m > 1 ? 's' : ''}`, s && `${s} seconds`].filter(Boolean).join(' ');
}

// Runs outside React so splits and auto-pause are still felt with the screen off.
export function handleFix(fix: GpsFix) {
  const before = useStore.getState().activeRun;
  useStore.getState().ingestFix(fix);
  const after = useStore.getState().activeRun;
  if (!before || !after) return;
  intervalCue(after, Date.now());

  if (after.splits.length > before.splits.length) {
    haptics.split();
    const split = after.splits[after.splits.length - 1];
    const [mins, secs] = formatPace(split.pace).split(':');
    const [m, s] = formatDuration(after.activeDuration).split(':').slice(-2);
    const hours = Math.floor(after.activeDuration / 3600);
    speak(
      `${split.km} kilometer${split.km > 1 ? 's' : ''}. ` +
      `Time, ${hours ? `${hours} hours ` : ''}${parseInt(m)} minutes ${parseInt(s)} seconds. ` +
      `Last kilometer, ${parseInt(mins)} minutes ${parseInt(secs)} seconds.`,
    );
  }
  if (after.goalKm && before.distance < after.goalKm && after.distance >= after.goalKm) {
    haptics.celebrate();
    speak(`Goal reached. ${after.goalKm} kilometers. Great work.`);
  }
  if (!before.inVehicle && after.inVehicle) {
    haptics.pause();
    speak('Looks like you\'re in a vehicle. Recording is paused.');
  } else if (!before.isAutoPaused && after.isAutoPaused) {
    haptics.pause();
    speak('Auto paused');
  } else if (before.isAutoPaused && !after.isAutoPaused) {
    haptics.resume();
    speak('Resumed');
  }
}
