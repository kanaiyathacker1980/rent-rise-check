import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkNotice, type Notice } from '../src/rules.ts';
import { writeLetter } from '../src/letter.ts';
import { reminder } from '../src/reminder.ts';

const notice: Notice = { how: 'form4a', served: '2026-06-10', newRentStarts: '2026-09-03', tenancyStarted: '2025-01-03', period: 'monthly', lastIncrease: { kind: 'none' } };
const letter = (change: Partial<Notice>) => { const n = { ...notice, ...change }; return writeLetter(n, checkNotice(n, '2026-06-12'), 800, 850); };

test('tells the landlord which rule was missed and that the rent stays the same', () => {
  const text = letter({ served: '2026-07-04' })!;
  assert.match(text, /at least two months/);
  assert.match(text, /4 July 2026/);
  assert.match(text, /continue to pay £800 a month/);
  assert.doesNotMatch(text, /first day of a rent period/);
});
test('names every rule that was missed', () => {
  const text = letter({ served: '2026-08-20', tenancyStarted: '2026-01-03', newRentStarts: '2026-09-10' })!;
  for (const rule of [/two months/, /52 weeks/, /first day of a rent period/]) assert.match(text, rule);
});
test('a message instead of the form gets its own letter', () => {
  const text = letter({ how: 'other' })!;
  assert.match(text, /Form 4A/);
  assert.doesNotMatch(text, /3 September/);
});
test('when nothing is wrong it asks for a lower rent and does not call the notice invalid', () => {
  const text = letter({})!;
  assert.match(text, /lower/);
  assert.match(text, /3 September 2026/);
  assert.doesNotMatch(text, /not valid|does not follow/);
});
test('puts similar rents in the letter only when they support asking for less', () => {
  const n = notice;
  const write = (rents: number[]) => writeLetter(n, checkNotice(n, '2026-06-12'), 800, 850, rents)!;
  assert.match(write([790, 800, 840]), /similar homes nearby at £790, £800 and £840 a month/);
  assert.doesNotMatch(write([790, 800, 840]), /\[for example/);
  // The middle rent is above the new one, so quoting them would help the landlord.
  assert.doesNotMatch(write([800, 900, 950]), /£900/);
  assert.match(write([800, 900, 950]), /\[for example/);
});
test('writes no letter when the answer is to get advice', () => {
  assert.equal(letter({ served: '2026-04-30' }), null);
});
test('makes a calendar entry on the last day, with an earlier warning', () => {
  const lines = reminder('2026-09-02', new Date('2026-06-12T09:00:00Z')).split('\r\n');
  assert.ok(lines.includes('DTSTART;VALUE=DATE:20260902'));
  assert.ok(lines.includes('DTEND;VALUE=DATE:20260903'));
  assert.ok(lines.includes('TRIGGER:-P14D'));
  assert.ok(lines.includes('DTSTAMP:20260612T090000Z'));
  assert.ok(lines.every(line => line.length <= 75));
});
