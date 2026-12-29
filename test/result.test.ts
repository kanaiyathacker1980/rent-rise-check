import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkNotice, type Notice } from '../src/rules.ts';
import { resultPage } from '../src/result.ts';

const notice: Notice = { how: 'form4a', served: '2026-06-10', newRentStarts: '2026-09-03', tenancyStarted: '2025-01-03', period: 'monthly', lastIncrease: { kind: 'none' } };
const page = (change: Partial<Notice>, today = '2026-06-12') => { const n = { ...notice, ...change }; return resultPage(n, checkNotice(n, today), 800, 850); };

test('gives the last day, the fee and the letter while there is time to act', () => {
  const html = page({});
  for (const part of [/by 2 September 2026/, /£47/, /id="letter"/, /£600 more a year/]) assert.match(html, part);
});
test('offers the comparison only when the amount is the thing left to argue about', () => {
  assert.match(page({}), /id="compare"/);
  assert.doesNotMatch(page({ served: '2026-07-04' }), /id="compare"/);
  assert.doesNotMatch(page({}, '2026-09-03'), /id="compare"/);
});
test('once the start date has passed it sends people to advice and offers no letter', () => {
  for (const change of [{}, { served: '2026-07-04' }]) {
    const html = page(change, '2026-09-03');
    assert.match(html, /too late to apply/);
    assert.doesNotMatch(html, /id="letter"|id="remind"/);
  }
});
test('does not give the new fee, two-month rule or upper limit for a notice under the old rules', () => {
  const html = page({ served: '2026-04-20', newRentStarts: '2026-07-03' }, '2026-04-25');
  assert.match(html, /different rules/);
  assert.match(html, /higher than your landlord asked for/);
  assert.doesNotMatch(html, /£47|Two months’ notice|cannot make you pay more/);
});
