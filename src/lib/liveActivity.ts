import { native } from '../native';
import { haptics } from './haptics';
import { gymState, nextSet, runState } from './liveState';
import { useStore } from './store';

function onAction(id: string) {
  const s = useStore.getState();
  if (id === 'pause') { haptics.pause(); s.pauseRun(); }
  if (id === 'resume') { haptics.resume(); s.resumeRun(); }
  if (id === 'stillRunning') { haptics.resume(); s.swapRide(); }
  if (id === 'skipRest' || id === 'restDone') useStore.setState({ restEndsAt: null });
  if (id === 'setDone' && s.activeWorkout) {
    const next = nextSet(s.activeWorkout);
    if (!next) return;
    haptics.success();
    s.updateSet(next.exercise, next.set, { completed: true });
    useStore.setState({ restEndsAt: Date.now() + s.restTimerSeconds * 1000 });
  }
}

/** Mirrors the active run or workout into the notification area, status-bar chip and Samsung's Now Bar. */
export function startLiveActivity(): () => void {
  if (!native) return () => {};
  const n = native;
  const actions = n.addListener('onLiveAction', ({ id }) => onAction(id));
  let lastRun = 0;
  let trailing: ReturnType<typeof setTimeout> | undefined;

  const showRun = () => {
    const { activeRun } = useStore.getState();
    if (!activeRun) return;
    lastRun = Date.now();
    try { n.showRun(runState(activeRun, lastRun)); } catch { /* notifications are off */ }
  };
  const showGym = () => {
    const { activeWorkout, restEndsAt, runSettings } = useStore.getState();
    try {
      if (activeWorkout) n.showGym(gymState(activeWorkout, restEndsAt, Date.now()), restEndsAt ?? 0, runSettings.haptics);
      else n.hideGym();
    } catch { /* notifications are off */ }
  };

  n.setIsland(useStore.getState().prefs.island);
  if (useStore.getState().activeWorkout) showGym();
  // The tracking service posts its own notification a moment after the run starts, so look again.
  const retry = setInterval(() => { if (useStore.getState().activeRun) showRun(); }, 5000);

  const stop = useStore.subscribe((s, p) => {
    if (!s.activeRun && p.activeRun) { clearTimeout(trailing); n.hideRun(); }
    if (s.prefs.island !== p.prefs.island) n.setIsland(s.prefs.island);
    if (s.activeRun !== p.activeRun && s.activeRun) {
      const urgent = s.activeRun.status !== p.activeRun?.status || s.activeRun.isAutoPaused !== p.activeRun?.isAutoPaused;
      clearTimeout(trailing);
      const wait = urgent ? 0 : Math.max(0, 2000 - (Date.now() - lastRun));
      if (wait === 0) showRun(); else trailing = setTimeout(showRun, wait);
    }
    if (s.activeWorkout !== p.activeWorkout || s.restEndsAt !== p.restEndsAt) showGym();
  });
  return () => { stop(); actions.remove(); clearInterval(retry); clearTimeout(trailing); };
}

