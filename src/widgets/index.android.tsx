import React from 'react';
import { registerWidgetTaskHandler, requestWidgetUpdate, WidgetTaskHandlerProps } from 'react-native-android-widget';
import { gymTemplates } from '../data/templates';
import { planToday } from '../lib/coach';
import { dayKey } from '../lib/dates';
import { moveMinutes } from '../lib/stats';
import { ensureLoaded, useStore } from '../lib/store';
import { TodayWidget, WaterWidget, WidgetData } from './GoFitWidgets';

const WIDGETS = { GoFitToday: TodayWidget, GoFitWater: WaterWidget };
type WidgetName = keyof typeof WIDGETS;

function widgetData(): WidgetData {
  const s = useStore.getState();
  const today = dayKey();
  const plan = planToday(s.profile, s.runs, s.workouts, gymTemplates(s.templates), today);
  return {
    title: s.profile.coachReady ? plan.title : 'GoFit',
    sub: s.profile.coachReady ? plan.why : 'Tap to set up your coach',
    streak: s.streak.currentStreak,
    moveMin: Math.round(moveMinutes(s.runs, s.workouts, today)),
    kcal: Math.round((s.meals[today] ?? []).reduce((t, m) => t + m.foodItem.calories * m.servings, 0)),
    kcalGoal: s.profile.calorieTarget,
    waterMl: s.waterLog[today] ?? 0,
    waterGoal: s.profile.waterTarget,
  };
}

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
    if (s.waterLog !== p.waterLog || s.meals !== p.meals || s.runs !== p.runs || s.workouts !== p.workouts || s.profile !== p.profile) schedule();
  });
  return () => { clearTimeout(timer); stop(); };
}
