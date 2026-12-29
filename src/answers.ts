import { isDay, type Day } from './dates.ts';
import type { LastIncrease, Notice, Period } from './rules.ts';

export type Stop = 'not-england' | 'lodger' | 'social' | 'other-home' | 'unsure-form';
export type Answers =
  | { kind: 'stop'; why: Stop }
  | { kind: 'errors'; errors: Record<string, string> }
  | { kind: 'ready'; notice: Notice; rentNow: number; rentNew: number };

const PERIODS: Period[] = ['weekly', 'fortnightly', 'four-weekly', 'monthly'];
const CHOOSE = 'Choose an answer.';

/** An amount as people write it, or null if it is not one. */
export function readMoney(text: string): number | null {
  const value = text.replace(/[£,\s]/g, '');
  return /^\d+(\.\d{1,2})?$/.test(value) && Number(value) > 0 ? Number(value) : null;
}

/** Turns what was typed into a notice to check, or says what is missing. */
export function readAnswers(form: Record<string, string>, today: Day): Answers {
  if (form.country === 'elsewhere') return { kind: 'stop', why: 'not-england' };
  if (form.landlord === 'lives-here') return { kind: 'stop', why: 'lodger' };
  if (form.landlord === 'social') return { kind: 'stop', why: 'social' };
  if (form.landlord === 'other') return { kind: 'stop', why: 'other-home' };
  if (form.how === 'unsure') return { kind: 'stop', why: 'unsure-form' };

  const errors: Record<string, string> = {};
  const choice = <T extends string>(name: string, allowed: readonly T[]): T => {
    const value = form[name] as T;
    if (!allowed.includes(value)) errors[name] = CHOOSE;
    return value;
  };
  const day = (name: string): Day => {
    const value = form[name] ?? '';
    if (!isDay(value)) errors[name] = 'Enter a full date.';
    return value;
  };
  const amount = (name: string): number => {
    const value = readMoney(form[name] ?? '');
    if (value === null) errors[name] = 'Enter an amount, like 850 or 850.50.';
    return value ?? 0;
  };
  /** Only adds a message if both answers were readable. */
  const refuse = (when: boolean, name: string, message: string, ...needs: string[]) => {
    if (when && ![name, ...needs].some(n => errors[n])) errors[name] = message;
  };

  choice('country', ['england']);
  choice('landlord', ['private']);
  const how = choice('how', ['form4a', 'other']);
  const served = day('served');
  // A text or email may give no start date. It cannot raise the rent whatever date it gives.
  const newRentStarts = how === 'other' ? served : day('newRentStarts');
  const tenancyStarted = day('tenancyStarted');
  const period = choice('period', PERIODS);
  const increase = choice('increase', ['none', 'informal', 'formal', 'review-clause']);
  const lastIncrease = readIncrease();
  const rentNow = amount('rentNow');
  const rentNew = amount('rentNew');

  refuse(served > today, 'served', 'This date is in the future.');
  refuse(tenancyStarted > served, 'tenancyStarted', 'This is after the date you got the notice.', 'served');
  refuse(newRentStarts < tenancyStarted, 'newRentStarts', 'This is before your tenancy started.', 'tenancyStarted');
  refuse(rentNew <= rentNow, 'rentNew', 'This is not more than your rent now.', 'rentNow');
  if (Object.keys(errors).length) return { kind: 'errors', errors };
  return { kind: 'ready', notice: { how, served, newRentStarts, tenancyStarted, period, lastIncrease }, rentNow, rentNew };

  function readIncrease(): LastIncrease {
    if (increase !== 'formal' && increase !== 'review-clause') return { kind: 'none' };
    const date = day('lastIncrease');
    refuse(date < tenancyStarted, 'lastIncrease', 'This is before your tenancy started.', 'tenancyStarted');
    refuse(date > served, 'lastIncrease', 'This is after the date you got the notice.', 'served');
    if (increase === 'review-clause') return { kind: 'review-clause', date };
    if (choice('onlyIncrease', ['yes', 'no']) !== 'no') return { kind: 'formal', date, first: date };
    const first = day('firstIncrease');
    refuse(first > date, 'firstIncrease', 'This is after the last increase.', 'lastIncrease');
    refuse(first < tenancyStarted, 'firstIncrease', 'This is before your tenancy started.', 'tenancyStarted');
    return { kind: 'formal', date, first };
  }
}
