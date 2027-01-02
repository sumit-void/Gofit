import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { addDays } from 'date-fns/addDays';
import { differenceInCalendarDays } from 'date-fns/differenceInCalendarDays';
import { format } from 'date-fns/format';
import { parseISO } from 'date-fns/parseISO';
import { startOfWeek } from 'date-fns/startOfWeek';

export const dayKey = (d: Date | number = new Date()) => format(d, 'yyyy-MM-dd');

// `new Date('2026-01-05')` is midnight UTC, which is the wrong day in many time zones; parseISO is local.
export const parseDay = (key: string) => parseISO(key);

export const shiftDay = (key: string, days: number) => dayKey(addDays(parseDay(key), days));

export const weekStartKey = (key: string = dayKey()) =>
  dayKey(startOfWeek(parseDay(key), { weekStartsOn: 1 }));

export const weekEndKey = (key: string = dayKey()) => shiftDay(weekStartKey(key), 6);

export function relativeDay(key: string, today: string = dayKey()): string {
  const days = differenceInCalendarDays(parseDay(today), parseDay(key));
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days === -1) return 'Tomorrow';
  if (days > 1 && days < 7) return `${days} days ago`;
  const sameYear = key.slice(0, 4) === today.slice(0, 4);
  return format(parseDay(key), sameYear ? 'MMM d' : 'MMM d, yyyy');
}

export function useToday(): string {
  const [today, setToday] = useState(dayKey());
  useEffect(() => {
    const check = () => setToday(dayKey());
    const timer = setInterval(check, 30000);
    const sub = AppState.addEventListener('change', check);
    return () => { clearInterval(timer); sub.remove(); };
  }, []);
  return today;
}

/** A day passed in a link. Anything that isn't a real day up to today becomes today. */
export function dayFromLink(day?: string): string {
  const today = dayKey();
  return day && /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day)) && day <= today ? day : today;
}
