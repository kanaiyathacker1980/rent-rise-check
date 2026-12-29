import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compare } from '../src/compare.ts';

test('says how the new rent sits against similar homes', () => {
  assert.deepEqual(compare(1000, [900, 950, 1100]), { homes: 3, cheaper: 2, middle: 950 });
  assert.deepEqual(compare(1000, [1100, 900, 950, 1000]), { homes: 4, cheaper: 2, middle: 975 });
});
test('needs at least three homes before it says anything', () => {
  assert.equal(compare(1000, [900, 950]), null);
  assert.equal(compare(1000, []), null);
});
test('does not change the list it is given', () => {
  const rents = [1100, 900, 950];
  compare(1000, rents);
  assert.deepEqual(rents, [1100, 900, 950]);
});
