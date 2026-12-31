import React from 'react';
import { ColorProp, FlexWidget, SvgWidget, TextWidget } from 'react-native-android-widget';
import { Prefs } from '../lib/types';

export interface WidgetData {
  style: Prefs['widgetStyle'];
  planTitle: string;
  planWhy: string;
  streak: number;
  activeToday: boolean;
  steps: number;
  stepGoal: number;
  stepsOn: boolean;
  week: { label: string; steps: number; today: boolean }[];
  moveMin: number;
  kcal: number;
  kcalGoal: number;
  protein: number;
  proteinGoal: number;
  waterMl: number;
  waterGoal: number;
  workoutName: string;
  lifts: { name: string; target: string }[];
  lastRun: { title: string; stats: string; path: string } | null;
}

interface Palette { bg: ColorProp; text: ColorProp; soft: ColorProp; track: string; green: string; blue: string; amber: string; cyan: string }

const PALETTES: Record<Prefs['widgetStyle'], Palette> = {
  dark: { bg: '#18181B', text: '#FAFAFA', soft: '#A1A1AA', track: '#3F3F46', green: '#4ADE80', blue: '#60A5FA', amber: '#FBBF24', cyan: '#22D3EE' },
  light: { bg: '#FFFFFF', text: '#18181B', soft: '#52525B', track: '#E4E4E7', green: '#15803D', blue: '#1D4ED8', amber: '#B45309', cyan: '#0E7490' },
  clear: { bg: 'rgba(0, 0, 0, 0.35)', text: '#FFFFFF', soft: '#E4E4E7', track: '#71717A', green: '#4ADE80', blue: '#93C5FD', amber: '#FCD34D', cyan: '#67E8F9' },
};

type Props = { data: WidgetData };
const c = (color: string) => color as ColorProp;

function Shell({ p, uri, label, children, row }: { p: Palette; uri: string; label: string; children: React.ReactNode; row?: boolean }) {
  return (
    <FlexWidget
      clickAction="OPEN_URI" clickActionData={{ uri }} accessibilityLabel={label}
      style={{
        height: 'match_parent', width: 'match_parent', backgroundColor: p.bg, borderRadius: 24, padding: 14,
        flexDirection: row ? 'row' : 'column', justifyContent: 'space-between', alignItems: row ? 'center' : 'flex-start',
      }}
    >
      {children}
    </FlexWidget>
  );
}

const Big = ({ text, p, size = 24 }: { text: string; p: Palette; size?: number }) =>
  <TextWidget text={text} maxLines={1} truncate="END" style={{ fontSize: size, fontWeight: '700', color: p.text }} />;
const Small = ({ text, color, size = 12 }: { text: string; color: ColorProp; size?: number }) =>
  <TextWidget text={text} maxLines={1} truncate="END" style={{ fontSize: size, fontWeight: '500', color }} />;

function Bar({ progress, color, track }: { progress: number; color: string; track: string }) {
  const filled = Math.round(Math.min(1, Math.max(0, progress || 0)) * 100);
  return (
    <FlexWidget style={{ flexDirection: 'row', height: 6, width: 'match_parent', borderRadius: 3, backgroundColor: c(track) }}>
      {filled > 0 && <FlexWidget style={{ flex: filled, height: 6, borderRadius: 3, backgroundColor: c(color) }} />}
      {filled < 100 && <FlexWidget style={{ flex: 100 - filled, height: 6 }} />}
    </FlexWidget>
  );
}

function Meter({ label, value, progress, color, p }: { label: string; value: string; progress: number; color: string; p: Palette }) {
  return (
    <FlexWidget style={{ flex: 1, flexDirection: 'column' }}>
      <Small text={label} color={c(color)} />
      <Big text={value} p={p} size={15} />
      <FlexWidget style={{ height: 5 }} />
      <Bar progress={progress} color={color} track={p.track} />
    </FlexWidget>
  );
}

export function ringsSvg(rings: { progress: number; color: string }[], track: string): string {
  const parts = rings.map(({ progress, color }, i) => {
    const r = 44 - i * 11;
    const length = 2 * Math.PI * r;
    const done = Math.min(1, Math.max(0, progress || 0));
    const arc = done > 0
      ? `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(done * length).toFixed(1)} ${length.toFixed(1)}" transform="rotate(-90 50 50)"/>` : '';
    return `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${track}" stroke-width="8"/>${arc}`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${parts.join('')}</svg>`;
}

const stepText = (d: WidgetData) => (d.stepsOn ? d.steps.toLocaleString() : 'Off');

export function TodayWidget({ data: d }: Props) {
  const p = PALETTES[d.style];
  return (
    <Shell p={p} uri="gofit://quick/home" label={`GoFit today. ${d.planTitle}`}>
      <FlexWidget style={{ flexDirection: 'column', width: 'match_parent' }}>
        <Big text={d.planTitle} p={p} size={18} />
        <Small text={d.planWhy} color={p.soft} />
      </FlexWidget>
      <FlexWidget style={{ flexDirection: 'row', flexGap: 14, width: 'match_parent' }}>
        <Meter label="Move" value={`${d.moveMin} min`} progress={d.moveMin / 30} color={p.green} p={p} />
        <Meter label="Eat" value={`${d.kcal} kcal`} progress={d.kcal / d.kcalGoal} color={p.amber} p={p} />
        <Meter label="Drink" value={`${(d.waterMl / 1000).toFixed(1)} L`} progress={d.waterMl / d.waterGoal} color={p.blue} p={p} />
      </FlexWidget>
    </Shell>
  );
}

export function WaterWidget({ data: d }: Props) {
  const p = PALETTES[d.style];
  return (
    <Shell p={p} uri="gofit://quick/home" label="GoFit water">
      <FlexWidget style={{ flexDirection: 'column' }}>
        <Small text="Water" color={c(p.blue)} />
        <Big text={`${(d.waterMl / 1000).toFixed(2)} L`} p={p} />
        <Small text={`of ${(d.waterGoal / 1000).toFixed(1)} L`} color={p.soft} />
      </FlexWidget>
      <FlexWidget
        clickAction="ADD_WATER" accessibilityLabel="Add 250 millilitres"
        style={{ width: 'match_parent', height: 40, borderRadius: 20, backgroundColor: '#1D4ED8', alignItems: 'center', justifyContent: 'center' }}
      >
        <TextWidget text="+ 250 ml" style={{ fontSize: 14, color: '#FFFFFF', fontWeight: '700' }} />
      </FlexWidget>
    </Shell>
  );
}

export function StepsWidget({ data: d }: Props) {
  const p = PALETTES[d.style];
  return (
    <Shell p={p} uri="gofit://quick/steps" label={`${d.steps} steps`}>
      <Small text="Steps" color={c(p.green)} />
      <Big text={stepText(d)} p={p} size={28} />
      <FlexWidget style={{ flexDirection: 'column', width: 'match_parent', flexGap: 5 }}>
        <Bar progress={d.steps / d.stepGoal} color={p.green} track={p.track} />
        <Small text={d.stepsOn ? `Goal ${d.stepGoal.toLocaleString()}` : 'Tap to turn on'} color={p.soft} />
      </FlexWidget>
    </Shell>
  );
}

export function RingsWidget({ data: d }: Props) {
  const p = PALETTES[d.style];
  const rings = [
    ...(d.stepsOn ? [{ progress: d.steps / d.stepGoal, color: p.cyan }] : []),
    { progress: d.moveMin / 30, color: p.green },
    { progress: d.kcal / d.kcalGoal, color: p.amber },
    { progress: d.waterMl / d.waterGoal, color: p.blue },
  ];
  return (
    <FlexWidget
      clickAction="OPEN_URI" clickActionData={{ uri: 'gofit://quick/home' }} accessibilityLabel="GoFit rings"
      style={{ height: 'match_parent', width: 'match_parent', backgroundColor: p.bg, borderRadius: 24, alignItems: 'center', justifyContent: 'center' }}
    >
      <SvgWidget svg={ringsSvg(rings, p.track)} style={{ height: 112, width: 112 }} />
    </FlexWidget>
  );
}

export function StreakWidget({ data: d }: Props) {
  const p = PALETTES[d.style];
  return (
    <Shell p={p} uri="gofit://quick/home" label={`${d.streak} day streak`} row>
      <Big text={`${d.streak}`} p={p} size={30} />
      <FlexWidget style={{ flex: 1, flexDirection: 'column', marginLeft: 10 }}>
        <Big text={d.streak === 1 ? 'day' : 'days'} p={p} size={14} />
        <Small text={d.activeToday ? 'Done today' : 'Move today'} color={d.activeToday ? c(p.green) : p.soft} />
      </FlexWidget>
    </Shell>
  );
}

export function StartRunWidget() {
  return (
    <FlexWidget
      clickAction="OPEN_URI" clickActionData={{ uri: 'gofit://quick/run' }} accessibilityLabel="Start a run"
      style={{ height: 'match_parent', width: 'match_parent', backgroundColor: '#1D4ED8', borderRadius: 24, alignItems: 'center', justifyContent: 'center' }}
    >
      <TextWidget text="▶  Start run" maxLines={1} style={{ fontSize: 17, fontWeight: '700', color: '#FFFFFF' }} />
    </FlexWidget>
  );
}

export function WorkoutWidget({ data: d }: Props) {
  const p = PALETTES[d.style];
  return (
    <Shell p={p} uri="gofit://quick/gym" label={`Next workout ${d.workoutName}`}>
      <FlexWidget style={{ flexDirection: 'column' }}>
        <Small text="Next workout" color={c(p.green)} />
        <Big text={d.workoutName} p={p} size={18} />
      </FlexWidget>
      <FlexWidget style={{ flexDirection: 'column', width: 'match_parent', flexGap: 3 }}>
        {d.lifts.map((l) => (
          <FlexWidget key={l.name} style={{ flexDirection: 'row', justifyContent: 'space-between', width: 'match_parent' }}>
            <Small text={l.name} color={p.soft} size={13} />
            <Small text={l.target} color={p.text} size={13} />
          </FlexWidget>
        ))}
      </FlexWidget>
    </Shell>
  );
}

export function FoodWidget({ data: d }: Props) {
  const p = PALETTES[d.style];
  return (
    <Shell p={p} uri="gofit://quick/food" label="Food today" row>
      <Meter label="Calories left" value={`${Math.max(0, d.kcalGoal - d.kcal)}`} progress={d.kcal / d.kcalGoal} color={p.amber} p={p} />
      <FlexWidget style={{ width: 16, height: 1 }} />
      <Meter label="Protein left" value={`${Math.max(0, d.proteinGoal - d.protein)} g`} progress={d.protein / d.proteinGoal} color={p.blue} p={p} />
    </Shell>
  );
}

export function WeekWidget({ data: d }: Props) {
  const p = PALETTES[d.style];
  const max = Math.max(d.stepGoal, ...d.week.map((x) => x.steps));
  const total = d.week.reduce((t, x) => t + x.steps, 0);
  return (
    <Shell p={p} uri="gofit://quick/steps" label="Steps this week">
      <FlexWidget style={{ flexDirection: 'row', justifyContent: 'space-between', width: 'match_parent' }}>
        <Small text="Last 7 days" color={c(p.green)} />
        <Small text={d.stepsOn ? `${total.toLocaleString()} steps` : 'Tap to turn on steps'} color={p.soft} />
      </FlexWidget>
      <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        {d.week.map((x, i) => (
          <FlexWidget key={i} style={{ flexDirection: 'column', alignItems: 'center', flexGap: 4 }}>
            <FlexWidget style={{ width: 22, height: Math.max(4, Math.round((x.steps / max) * 58)), borderRadius: 6, backgroundColor: c(x.steps >= d.stepGoal ? p.green : x.today ? p.cyan : p.track) }} />
            <Small text={x.label} color={x.today ? p.text : p.soft} size={11} />
          </FlexWidget>
        ))}
      </FlexWidget>
    </Shell>
  );
}

export function LastRunWidget({ data: d }: Props) {
  const p = PALETTES[d.style];
  if (!d.lastRun) {
    return <Shell p={p} uri="gofit://quick/run" label="No runs yet"><Small text="Last run" color={c(p.blue)} /><Big text="No runs yet" p={p} size={18} /><Small text="Tap to start one" color={p.soft} /></Shell>;
  }
  return (
    <Shell p={p} uri="gofit://quick/home" label={d.lastRun.title} row>
      <FlexWidget style={{ flex: 1, flexDirection: 'column', flexGap: 2 }}>
        <Small text="Last run" color={c(p.blue)} />
        <Big text={d.lastRun.title} p={p} size={20} />
        <Small text={d.lastRun.stats} color={p.soft} size={13} />
      </FlexWidget>
      {!!d.lastRun.path && (
        <SvgWidget
          svg={`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="${d.lastRun.path}" fill="none" stroke="${p.blue}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`}
          style={{ width: 90, height: 90 }}
        />
      )}
    </Shell>
  );
}
