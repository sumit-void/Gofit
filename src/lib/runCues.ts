import * as Speech from 'expo-speech';
import { haptics } from './haptics';
import { formatDuration, formatPace } from './calculators';
import { GpsFix } from './runEngine';
import { useStore } from './store';

export function speak(text: string) {
  if (useStore.getState().runSettings.audioCues) Speech.speak(text, { rate: 1 });
}

// Runs outside React so splits and auto-pause are still felt with the screen off.
export function handleFix(fix: GpsFix) {
  const before = useStore.getState().activeRun;
  useStore.getState().ingestFix(fix);
  const after = useStore.getState().activeRun;
  if (!before || !after) return;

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
  if (!before.isAutoPaused && after.isAutoPaused) {
    haptics.pause();
    speak('Auto paused');
  } else if (before.isAutoPaused && !after.isAutoPaused) {
    haptics.resume();
    speak('Resumed');
  }
}
