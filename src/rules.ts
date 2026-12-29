import { addDays, addMonths, daysBetween, isDay, type Day } from './dates.ts';

/**
 * The rules for raising the rent of a private assured tenancy in England, from section 13 of the Housing Act 1988 as
 * changed on 1 May 2026, and the guidance notes on the official Form 4A. docs/design.md lists the source of each rule.
 */
export type Period = 'weekly' | 'fortnightly' | 'four-weekly' | 'monthly';

export type LastIncrease =
  | { kind: 'none' }
  /** By a section 13 notice or a tribunal decision. "first" is the first such increase since 11 February 2003. */
  | { kind: 'formal'; date: Day; first: Day }
  | { kind: 'review-clause'; date: Day };

export interface Notice {
  how: 'form4a' | 'other';
  served: Day;
  newRentStarts: Day;
  tenancyStarted: Day;
  period: Period;
  lastIncrease: LastIncrease;
}

export type ProblemKind = 'wrong-form' | 'too-little-notice' | 'first-year' | 'too-soon-after-last' | 'wrong-day';
/** "earliest" is the first date this one rule would allow. */
export interface Problem { kind: ProblemKind; earliest: Day | null }

export interface Result {
  verdict: 'problem' | 'get-advice' | 'no-problem-found';
  problems: Problem[];
  unsure: ('old-rules' | 'review-clause')[];
  /** The first date that passes every rule, counting from the notice that was served. */
  earliestStart: Day | null;
  /** The tribunal must receive a challenge before the new rent starts. */
  tribunal: { lastDay: Day; passed: boolean } | null;
}

const NEW_RULES_BEGAN = '2026-05-01';
const PERIOD_DAYS = { weekly: 7, fortnightly: 14, 'four-weekly': 28 };

export function checkNotice(notice: Notice, today: Day): Result {
  refuseImpossibleDates(notice);
  const { how, served, newRentStarts, tenancyStarted, lastIncrease } = notice;
  if (how === 'other') {
    if (served < NEW_RULES_BEGAN) return { verdict: 'get-advice', problems: [], unsure: ['old-rules'], earliestStart: null, tribunal: null };
    return { verdict: 'problem', problems: [{ kind: 'wrong-form', earliest: null }], unsure: [], earliestStart: null, tribunal: null };
  }
  const tribunal = { lastDay: addDays(newRentStarts, -1), passed: today >= newRentStarts };
  if (served < NEW_RULES_BEGAN) return { verdict: 'get-advice', problems: [], unsure: ['old-rules'], earliestStart: null, tribunal };

  const limits: { kind: ProblemKind; earliest: Day }[] = [
    { kind: 'too-little-notice', earliest: addMonths(served, 2) },
    { kind: 'first-year', earliest: addDays(tenancyStarted, 52 * 7) },
  ];
  if (lastIncrease.kind === 'formal') limits.push({ kind: 'too-soon-after-last', earliest: afterLastIncrease(lastIncrease.date, lastIncrease.first) });

  const problems: Problem[] = limits.filter(limit => newRentStarts < limit.earliest);
  if (!startsAPeriod(notice, newRentStarts)) problems.push({ kind: 'wrong-day', earliest: nextPeriodStart(notice, newRentStarts) });
  const unsure: Result['unsure'] = lastIncrease.kind === 'review-clause' && newRentStarts < addDays(lastIncrease.date, 52 * 7) ? ['review-clause'] : [];
  return {
    verdict: problems.length ? 'problem' : unsure.length ? 'get-advice' : 'no-problem-found',
    problems,
    unsure,
    earliestStart: nextPeriodStart(notice, limits.map(limit => limit.earliest).sort().at(-1)!),
    tribunal,
  };
}

/** 52 weeks, or 53 when 52 would fall more than 6 days before the anniversary of the first increase. */
function afterLastIncrease(last: Day, first: Day): Day {
  const year = addDays(last, 52 * 7);
  const years = Number(year.slice(0, 4)) - Number(first.slice(0, 4));
  const anniversary = [years - 1, years, years + 1].map(n => addMonths(first, 12 * n))
    .sort((a, b) => Math.abs(daysBetween(year, a)) - Math.abs(daysBetween(year, b)))[0]!;
  return daysBetween(year, anniversary) > 6 ? addDays(year, 7) : year;
}

function startsAPeriod({ period, tenancyStarted }: Notice, day: Day): boolean {
  if (period !== 'monthly') return daysBetween(tenancyStarted, day) % PERIOD_DAYS[period] === 0;
  const months = (Number(day.slice(0, 4)) - Number(tenancyStarted.slice(0, 4))) * 12 + Number(day.slice(5, 7)) - Number(tenancyStarted.slice(5, 7));
  return addMonths(tenancyStarted, months) === day;
}

function nextPeriodStart(notice: Notice, from: Day): Day {
  let day = from;
  while (!startsAPeriod(notice, day)) day = addDays(day, 1);
  return day;
}

function refuseImpossibleDates({ served, newRentStarts, tenancyStarted, lastIncrease }: Notice): void {
  const days = [served, newRentStarts, tenancyStarted, ...(lastIncrease.kind === 'none' ? [] : [lastIncrease.date]), ...(lastIncrease.kind === 'formal' ? [lastIncrease.first] : [])];
  for (const day of days) if (!isDay(day)) throw new Error('"' + day + '" is not a real date.');
  if (served < tenancyStarted) throw new Error('The notice date is before your tenancy started.');
  if (newRentStarts < tenancyStarted) throw new Error('The new rent date is before your tenancy started.');
  if (lastIncrease.kind === 'none') return;
  if (lastIncrease.date < tenancyStarted) throw new Error('The last increase is before your tenancy started.');
  if (lastIncrease.kind === 'formal' && lastIncrease.first > lastIncrease.date) throw new Error('The first increase cannot be after the last one.');
}
