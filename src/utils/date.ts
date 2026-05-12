import { format, formatDistanceToNowStrict, isToday } from 'date-fns';
import type { Timestamp } from 'firebase/firestore';

export function toDate(value?: Timestamp) {
  return value?.toDate?.() ?? new Date();
}

export function relativeTime(value?: Timestamp) {
  return `${formatDistanceToNowStrict(toDate(value), { addSuffix: true })}`;
}

export function taskDay(value?: Timestamp) {
  const date = toDate(value);
  return isToday(date) ? 'Today' : format(date, 'EEE, dd MMM');
}

export function clockTime(value?: Timestamp) {
  return format(toDate(value), 'h:mm a');
}

export function fullDate(value?: Timestamp) {
  return format(toDate(value), 'dd MMM yyyy');
}
