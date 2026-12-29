import React from 'react';
import { ColorProp, FlexWidget, TextWidget } from 'react-native-android-widget';
import { colors } from '../lib/theme';

const hex = (c: string) => c as ColorProp;
const CARD = { backgroundColor: hex('#18181B'), borderRadius: 24, padding: 16, height: 'match_parent', width: 'match_parent' } as const;

export interface WidgetData {
  title: string;
  sub: string;
  streak: number;
  moveMin: number;
  kcal: number;
  kcalGoal: number;
  waterMl: number;
  waterGoal: number;
}

function Meter({ label, value, progress, color }: { label: string; value: string; progress: number; color: string }) {
  const filled = Math.round(Math.min(1, Math.max(0, progress || 0)) * 100);
  return (
    <FlexWidget style={{ flex: 1, flexDirection: 'column' }}>
      <TextWidget text={label} style={{ fontSize: 12, color: hex(color), fontWeight: '600' }} />
      <TextWidget text={value} maxLines={1} style={{ fontSize: 15, color: hex('#FAFAFA'), fontWeight: '700' }} />
      <FlexWidget style={{ flexDirection: 'row', height: 5, width: 'match_parent', borderRadius: 3, backgroundColor: hex('#3F3F46'), marginTop: 5 }}>
        {filled > 0 && <FlexWidget style={{ flex: filled, height: 5, borderRadius: 3, backgroundColor: hex(color) }} />}
        {filled < 100 && <FlexWidget style={{ flex: 100 - filled, height: 5 }} />}
      </FlexWidget>
    </FlexWidget>
  );
}

export function TodayWidget({ data: d }: { data: WidgetData }) {
  return (
    <FlexWidget clickAction="OPEN_APP" style={{ ...CARD, flexDirection: 'column', justifyContent: 'space-between' }} accessibilityLabel={`GoFit today. ${d.title}`}>
      <FlexWidget style={{ flexDirection: 'row', justifyContent: 'space-between', width: 'match_parent' }}>
        <FlexWidget style={{ flex: 1, flexDirection: 'column' }}>
          <TextWidget text={d.title} maxLines={1} truncate="END" style={{ fontSize: 19, color: hex('#FAFAFA'), fontWeight: '700' }} />
          <TextWidget text={d.sub} maxLines={1} truncate="END" style={{ fontSize: 13, color: hex('#A1A1AA') }} />
        </FlexWidget>
        {d.streak > 0 && <TextWidget text={`${d.streak} day${d.streak > 1 ? 's' : ''}`} style={{ fontSize: 13, color: hex(colors.accent.greenLight), fontWeight: '700' }} />}
      </FlexWidget>
      <FlexWidget style={{ flexDirection: 'row', flexGap: 14, width: 'match_parent' }}>
        <Meter label="Move" value={`${d.moveMin} min`} progress={d.moveMin / 30} color={colors.accent.green} />
        <Meter label="Eat" value={`${d.kcal} kcal`} progress={d.kcal / d.kcalGoal} color={colors.status.warning} />
        <Meter label="Drink" value={`${(d.waterMl / 1000).toFixed(1)} L`} progress={d.waterMl / d.waterGoal} color={colors.brand.blueLight} />
      </FlexWidget>
    </FlexWidget>
  );
}

export function WaterWidget({ data: d }: { data: WidgetData }) {
  return (
    <FlexWidget clickAction="OPEN_APP" style={{ ...CARD, flexDirection: 'column', justifyContent: 'space-between' }}>
      <FlexWidget style={{ flexDirection: 'column' }}>
        <TextWidget text="Water" style={{ fontSize: 13, color: hex(colors.brand.blueLight), fontWeight: '600' }} />
        <TextWidget text={`${(d.waterMl / 1000).toFixed(2)} L`} maxLines={1} style={{ fontSize: 24, color: hex('#FAFAFA'), fontWeight: '700' }} />
        <TextWidget text={`of ${(d.waterGoal / 1000).toFixed(1)} L`} style={{ fontSize: 12, color: hex('#A1A1AA') }} />
      </FlexWidget>
      <FlexWidget
        clickAction="ADD_WATER" accessibilityLabel="Add 250 millilitres"
        style={{ width: 'match_parent', height: 40, borderRadius: 20, backgroundColor: hex('#2563EB'), alignItems: 'center', justifyContent: 'center' }}
      >
        <TextWidget text="+ 250 ml" style={{ fontSize: 14, color: hex('#FFFFFF'), fontWeight: '700' }} />
      </FlexWidget>
    </FlexWidget>
  );
}
