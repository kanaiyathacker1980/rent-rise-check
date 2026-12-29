import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkNotice, type Notice, type ProblemKind } from '../src/rules.ts';

/** Shelter's published example of a valid notice: tenancy from 3 January 2025, notice on 10 June 2026, new rent from 3 September 2026. */
const steve: Notice = { how: 'form4a', served: '2026-06-10', newRentStarts: '2026-09-03', tenancyStarted: '2025-01-03', period: 'monthly', lastIncrease: { kind: 'none' } };
const check = (change: Partial<Notice>, today = '2026-06-12') => checkNotice({ ...steve, ...change }, today);
const kinds = (change: Partial<Notice>): ProblemKind[] => check(change).problems.map(p => p.kind);

test("finds nothing wrong with Shelter's example of a valid notice", () => {
  assert.equal(check({}).verdict, 'no-problem-found');
});
test('a text, email or phone call does not raise the rent', () => {
  const result = check({ how: 'other' });
  assert.equal(result.verdict, 'problem');
  assert.deepEqual(result.problems.map(p => p.kind), ['wrong-form']);
});
test('two months to the day is enough, one day less is not', () => {
  assert.deepEqual(kinds({ served: '2026-07-03' }), []);
  assert.deepEqual(kinds({ served: '2026-07-04' }), ['too-little-notice']);
});
test('counts two months from the end of a long month', () => {
  // Two months after 31 December is the last day of February.
  const from = { tenancyStarted: '2025-02-28', newRentStarts: '2027-02-28' };
  assert.deepEqual(kinds({ ...from, served: '2026-12-31' }), []);
  assert.deepEqual(kinds({ ...from, served: '2027-01-01' }), ['too-little-notice']);
});
test('no increase in the first 52 weeks of a tenancy', () => {
  // 3 October 2025 plus 52 weeks is 2 October 2026.
  assert.deepEqual(kinds({ tenancyStarted: '2025-10-03', newRentStarts: '2026-10-03' }), []);
  assert.deepEqual(kinds({ tenancyStarted: '2025-10-03', newRentStarts: '2026-09-03' }), ['first-year']);
});
test('no second increase within 52 weeks', () => {
  const last = (date: string) => ({ lastIncrease: { kind: 'formal', date, first: date } as const });
  assert.deepEqual(kinds(last('2025-09-03')), []);
  assert.deepEqual(kinds(last('2025-10-03')), ['too-soon-after-last']);
});
test('waits 53 weeks when 52 would creep more than 6 days before the first anniversary', () => {
  // Weekly tenancy, first raised Monday 7 April 2025. Last raised Monday 1 April 2030: 52 weeks later is 31 March 2031,
  // 7 days before the 7 April anniversary, so it must wait until 7 April.
  const weekly: Partial<Notice> = { period: 'weekly', tenancyStarted: '2024-01-01', served: '2031-01-06', lastIncrease: { kind: 'formal', date: '2030-04-01', first: '2025-04-07' } };
  assert.deepEqual(kinds({ ...weekly, newRentStarts: '2031-03-31' }), ['too-soon-after-last']);
  assert.deepEqual(kinds({ ...weekly, newRentStarts: '2031-04-07' }), []);
});
test('exactly 6 days before the anniversary is allowed', () => {
  const weekly: Partial<Notice> = { period: 'weekly', tenancyStarted: '2024-01-01', served: '2030-01-07', lastIncrease: { kind: 'formal', date: '2029-04-02', first: '2025-04-07' } };
  assert.deepEqual(kinds({ ...weekly, newRentStarts: '2030-04-01' }), []);
});
test('the new rent must start on the first day of a rent period', () => {
  assert.deepEqual(kinds({ newRentStarts: '2026-09-04' }), ['wrong-day']);
  // 5 January 2026 is a Monday.
  assert.deepEqual(kinds({ period: 'weekly', tenancyStarted: '2025-01-06', newRentStarts: '2026-09-07' }), []);
  assert.deepEqual(kinds({ period: 'weekly', tenancyStarted: '2025-01-06', newRentStarts: '2026-09-08' }), ['wrong-day']);
  assert.deepEqual(kinds({ period: 'four-weekly', tenancyStarted: '2025-01-06', newRentStarts: '2026-09-07' }), ['wrong-day']);
});
test('a tenancy from the 31st starts its months on the last day of short ones', () => {
  assert.deepEqual(kinds({ tenancyStarted: '2025-01-31', newRentStarts: '2026-09-30' }), []);
  assert.deepEqual(kinds({ tenancyStarted: '2025-01-31', newRentStarts: '2026-10-30' }), ['wrong-day']);
});
test('lists every problem, not only the first', () => {
  assert.deepEqual(kinds({ served: '2026-08-20', tenancyStarted: '2026-01-03', newRentStarts: '2026-09-10' }), ['too-little-notice', 'first-year', 'wrong-day']);
});
test('gives the earliest date that passes every rule', () => {
  assert.equal(check({}).earliestStart, '2026-09-03');
  assert.equal(check({ served: '2026-07-04' }).earliestStart, '2026-10-03');
  assert.equal(check({ tenancyStarted: '2026-01-03' }).earliestStart, '2027-01-03');
});
test('the earliest date itself always passes the check', () => {
  for (const period of ['weekly', 'fortnightly', 'four-weekly', 'monthly'] as const)
    for (const tenancyStarted of ['2024-02-29', '2025-01-31', '2025-08-15', '2026-05-30'])
      for (const served of ['2026-06-10', '2026-12-31', '2027-02-28']) {
        const { earliestStart } = check({ period, tenancyStarted, served });
        assert.deepEqual(kinds({ period, tenancyStarted, served, newRentStarts: earliestStart! }), [], [period, tenancyStarted, served, earliestStart].join(' '));
      }
});
test('gives no earliest date when there was no proper notice to count from', () => {
  assert.equal(check({ how: 'other' }).earliestStart, null);
});
test('the last day for the tribunal to get a challenge is the day before the new rent starts', () => {
  assert.deepEqual(check({}).tribunal, { lastDay: '2026-09-02', passed: false });
  assert.equal(check({}, '2026-09-02').tribunal?.passed, false);
  assert.equal(check({}, '2026-09-03').tribunal?.passed, true);
});
test('there is nothing to take to the tribunal without a notice', () => {
  assert.equal(check({ how: 'other' }).tribunal, null);
});
test('asks for advice when the last rise came from a rent review clause within a year', () => {
  const result = check({ lastIncrease: { kind: 'review-clause', date: '2026-02-03' } });
  assert.equal(result.verdict, 'get-advice');
  assert.deepEqual(result.unsure, ['review-clause']);
  assert.equal(check({ lastIncrease: { kind: 'review-clause', date: '2025-06-03' } }).verdict, 'no-problem-found');
});
test('a clear problem outweighs a point that needs advice', () => {
  assert.equal(check({ newRentStarts: '2026-09-04', lastIncrease: { kind: 'review-clause', date: '2026-02-03' } }).verdict, 'problem');
});
test('does not judge a notice given under the old rules', () => {
  const result = check({ served: '2026-04-30', newRentStarts: '2026-07-03' });
  assert.equal(result.verdict, 'get-advice');
  assert.deepEqual(result.unsure, ['old-rules']);
  assert.deepEqual(result.problems, []);
  assert.equal(check({ served: '2026-05-01', newRentStarts: '2026-07-03' }).verdict, 'no-problem-found');
});
test('refuses dates that are not real or cannot be right', () => {
  assert.throws(() => check({ served: '2026-02-30' }), /not a real date/);
  assert.throws(() => check({ served: '' }), /not a real date/);
  assert.throws(() => check({ tenancyStarted: '2026-07-01' }), /before your tenancy/);
  assert.throws(() => check({ lastIncrease: { kind: 'formal', date: '2024-01-01', first: '2024-01-01' } }), /before your tenancy/);
  assert.throws(() => check({ lastIncrease: { kind: 'formal', date: '2025-06-03', first: '2025-07-03' } }), /first increase/);
});
