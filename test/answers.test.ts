import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readAnswers } from '../src/answers.ts';

const filled = { country: 'england', landlord: 'private', how: 'form4a', served: '2026-06-10', newRentStarts: '2026-09-03', tenancyStarted: '2025-01-03', period: 'monthly', increase: 'none', rentNow: '800', rentNew: '850' };
const read = (change: Record<string, string>, today = '2026-06-12') => readAnswers({ ...filled, ...change }, today);
const errors = (change: Record<string, string>) => { const r = read(change); return r.kind === 'errors' ? r.errors : r.kind; };

test('turns a filled form into a notice', () => {
  const r = read({});
  assert.equal(r.kind, 'ready');
  if (r.kind !== 'ready') return;
  assert.deepEqual(r.notice, { how: 'form4a', served: '2026-06-10', newRentStarts: '2026-09-03', tenancyStarted: '2025-01-03', period: 'monthly', lastIncrease: { kind: 'none' } });
  assert.deepEqual([r.rentNow, r.rentNew], [800, 850]);
});
test('stops for homes these rules do not cover, before asking for anything else', () => {
  for (const [change, why] of [[{ country: 'elsewhere' }, 'not-england'], [{ landlord: 'lives-here' }, 'lodger'], [{ landlord: 'social' }, 'social'], [{ landlord: 'other' }, 'other-home'], [{ how: 'unsure' }, 'unsure-form']] as const)
    assert.deepEqual(readAnswers({ country: 'england', landlord: 'private', ...change }, '2026-06-12'), { kind: 'stop', why });
});
test('names every missing answer', () => {
  const r = readAnswers({}, '2026-06-12');
  assert.deepEqual(r.kind === 'errors' && Object.keys(r.errors), ['country', 'landlord', 'how', 'served', 'newRentStarts', 'tenancyStarted', 'period', 'increase', 'rentNow', 'rentNew']);
});
test('refuses answers that cannot be right', () => {
  assert.deepEqual(errors({ served: '2026-06-13' }), { served: 'This date is in the future.' });
  assert.deepEqual(errors({ tenancyStarted: '2026-06-11' }), { tenancyStarted: 'This is after the date you got the notice.' });
  assert.deepEqual(errors({ rentNew: '800' }), { rentNew: 'This is not more than your rent now.' });
  assert.deepEqual(errors({ rentNow: 'lots' }), { rentNow: 'Enter an amount, like 850 or 850.50.' });
});
test('reads amounts the way people write them', () => {
  const r = read({ rentNow: '£1,250.50', rentNew: ' 1300 ' });
  assert.deepEqual(r.kind === 'ready' && [r.rentNow, r.rentNew], [1250.5, 1300]);
});
test('asks about the first increase only when there was one by notice', () => {
  assert.deepEqual(errors({ increase: 'formal', lastIncrease: '2025-09-03' }), { onlyIncrease: 'Choose an answer.' });
  const once = read({ increase: 'formal', lastIncrease: '2025-09-03', onlyIncrease: 'yes' });
  assert.deepEqual(once.kind === 'ready' && once.notice.lastIncrease, { kind: 'formal', date: '2025-09-03', first: '2025-09-03' });
  assert.deepEqual(errors({ increase: 'formal', lastIncrease: '2025-09-03', onlyIncrease: 'no', firstIncrease: '2025-10-03' }), { firstIncrease: 'This is after the last increase.' });
  assert.deepEqual(errors({ increase: 'formal', lastIncrease: '2024-09-03', onlyIncrease: 'yes' }), { lastIncrease: 'This is before your tenancy started.' });
});
test('an informal rise does not start the one-year wait', () => {
  const r = read({ increase: 'informal' });
  assert.deepEqual(r.kind === 'ready' && r.notice.lastIncrease, { kind: 'none' });
});
test('a message instead of the form needs no start date', () => {
  const r = read({ how: 'other', newRentStarts: '' });
  assert.equal(r.kind, 'ready');
});
