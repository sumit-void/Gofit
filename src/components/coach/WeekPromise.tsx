import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { format } from 'date-fns/format';
import { parseDay } from '../../lib/dates';
import { DayState, Discipline } from '../../lib/discipline';
import { colors, fontSize, fontWeight } from '../../lib/theme';

const LOOK: Record<DayState, { icon?: keyof typeof Ionicons.glyphMap; bg: string; fg: string; says: string }> = {
  kept: { icon: 'checkmark', bg: colors.accent.green, fg: '#09090B', says: 'kept' },
  missed: { icon: 'close', bg: 'rgba(239,68,68,0.22)', fg: '#FCA5A5', says: 'missed' },
  today: { icon: 'flag', bg: '#fff', fg: '#09090B', says: 'today' },
  ahead: { bg: 'rgba(255,255,255,0.18)', fg: '#fff', says: 'planned' },
  excused: { icon: 'medkit', bg: 'rgba(255,255,255,0.12)', fg: '#D4D4D8', says: 'excused' },
  moved: { icon: 'arrow-forward', bg: 'rgba(255,255,255,0.12)', fg: '#D4D4D8', says: 'moved' },
  off: { bg: 'transparent', fg: '#71717A', says: 'rest' },
};

export function WeekPromise({ week }: { week: Discipline['week'] }) {
  return (
    <View style={styles.row}>
      {week.map(({ day, state }) => {
        const look = LOOK[state];
        return (
          <View key={day} style={styles.cell} accessible accessibilityLabel={`${format(parseDay(day), 'EEEE')}, ${look.says}`}>
            <View style={[styles.dot, { backgroundColor: look.bg }]}>
              {look.icon ? <Ionicons name={look.icon} size={15} color={look.fg} /> : state === 'off' && <View style={styles.rest} />}
            </View>
            <Text style={styles.letter}>{format(parseDay(day), 'EEEEE')}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  cell: { alignItems: 'center', gap: 4 },
  dot: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  rest: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#71717A' },
  letter: { color: '#D4D4D8', fontSize: fontSize.xs, fontWeight: fontWeight.medium },
});
