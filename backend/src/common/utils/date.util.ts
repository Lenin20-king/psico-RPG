import { randomBytes } from 'crypto';

export function generateFolio(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `FL-${y}${m}${d}-${randomBytes(4).toString('hex').toUpperCase()}`;
}

export function todayDateString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function yesterdayDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return todayDateString(d);
}

export function nextDateForWeekday(dayOfWeek: number, timeHHmm: string): string {
  const now = new Date();
  const [hh, mm] = timeHHmm.split(':').map(Number);
  const diff = (dayOfWeek - now.getDay() + 7) % 7;
  const target = new Date(now);
  target.setDate(now.getDate() + diff);
  target.setHours(hh || 17, mm || 0, 0, 0);
  if (diff === 0 && target.getTime() < now.getTime() - 60 * 60 * 1000) {
    target.setDate(target.getDate() + 7);
  }
  return todayDateString(target);
}

export function isActivityDueOnDate(
  activity: {
    assignedDate: string;
    isRecurring: boolean;
    recurrenceType: string;
    recurrenceDays: number[];
    recurrenceInterval: number;
    active: boolean;
  },
  dateStr: string,
): boolean {
  if (!activity.active) return false;
  if (dateStr < activity.assignedDate) return false;

  if (!activity.isRecurring || activity.recurrenceType === 'NONE') {
    return activity.assignedDate === dateStr;
  }

  const [y, m, d] = dateStr.split('-').map(Number);
  const target = new Date(y, m - 1, d);

  if (activity.recurrenceType === 'DAILY') return true;
  if (activity.recurrenceType === 'WEEKLY') {
    const days = Array.isArray(activity.recurrenceDays) ? activity.recurrenceDays : [];
    return days.length === 0 ? true : days.includes(target.getDay());
  }
  if (activity.recurrenceType === 'EVERY_N_DAYS') {
    const [ay, am, ad] = activity.assignedDate.split('-').map(Number);
    const start = new Date(ay, am - 1, ad);
    const diffDays = Math.round((target.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    const interval = Math.max(activity.recurrenceInterval || 1, 1);
    return diffDays >= 0 && diffDays % interval === 0;
  }
  return false;
}
