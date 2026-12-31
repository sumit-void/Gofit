import React from 'react';
import { registerWidgetTaskHandler, requestWidgetUpdate, WidgetTaskHandlerProps } from 'react-native-android-widget';
import { ensureLoaded, useStore } from '../lib/store';
import { syncSteps } from '../lib/steps';
import { widgetData } from './data';
import {
  FoodWidget, LastRunWidget, RingsWidget, StartRunWidget, StepsWidget, StreakWidget, TodayWidget, WaterWidget, WeekWidget, WorkoutWidget,
} from './GoFitWidgets';

const WIDGETS = {
  GoFitToday: TodayWidget, GoFitWater: WaterWidget, GoFitSteps: StepsWidget, GoFitRings: RingsWidget, GoFitStreak: StreakWidget,
  GoFitStartRun: StartRunWidget, GoFitWorkout: WorkoutWidget, GoFitFood: FoodWidget, GoFitWeek: WeekWidget, GoFitLastRun: LastRunWidget,
};
type WidgetName = keyof typeof WIDGETS;

const render = (name: WidgetName) => {
  const Widget = WIDGETS[name];
  return <Widget data={widgetData()} />;
};

async function updateAll() {
  await Promise.all((Object.keys(WIDGETS) as WidgetName[]).map((widgetName) =>
    requestWidgetUpdate({ widgetName, renderWidget: () => render(widgetName) })));
}

export function registerWidgets() {
  registerWidgetTaskHandler(async ({ widgetInfo, widgetAction, clickAction, renderWidget }: WidgetTaskHandlerProps) => {
    if (widgetAction === 'WIDGET_DELETED') return;
    await ensureLoaded();
    if (widgetAction === 'WIDGET_UPDATE') await syncSteps();
    if (widgetAction === 'WIDGET_CLICK' && clickAction === 'ADD_WATER') {
      useStore.getState().addWater(250);
      await useStore.getState().flush();
    }
    renderWidget(render(widgetInfo.widgetName as WidgetName));
  });
}

export function syncWidgets(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(() => { updateAll().catch(() => {}); }, 1500);
  };
  schedule();
  const stop = useStore.subscribe((s, p) => {
    if (s.waterLog !== p.waterLog || s.meals !== p.meals || s.runs !== p.runs || s.workouts !== p.workouts || s.profile !== p.profile || s.steps !== p.steps || s.prefs !== p.prefs) schedule();
  });
  return () => { clearTimeout(timer); stop(); };
}
