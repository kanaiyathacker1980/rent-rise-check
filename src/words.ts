import type { Day } from './dates.ts';
import type { Period } from './rules.ts';

const longDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const say = (day: Day): string => longDate.format(new Date(day + 'T00:00:00Z'));

export const money = (amount: number): string => '£' + amount.toLocaleString('en-GB', { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2 });

export const EVERY: Record<Period, string> = { weekly: 'a week', fortnightly: 'every two weeks', 'four-weekly': 'every four weeks', monthly: 'a month' };
export const TIMES_A_YEAR: Record<Period, number> = { weekly: 52, fortnightly: 26, 'four-weekly': 13, monthly: 12 };
