import test from 'node:test';
import assert from 'node:assert/strict';
import { levenshteinFull, levenshteinRolling } from '../src/levenshtein.js';
import { suggestNaive, suggestOptimized } from '../src/suggest.js';

const dict = (obj) => Object.entries(obj).map(([word, freq]) => ({ word, freq }));
const words = (result) => result.suggestions.map((s) => s.word);

test('known distances and empty strings', () => {
  for (const [a, b, d] of [['', '', 0], ['', 'abc', 3], ['abc', '', 3],
    ['kitten', 'sitting', 3], ['cat', 'cart', 1], ['amazom', 'amaze', 2]]) {
    assert.equal(levenshteinFull(a, b), d);
    assert.equal(levenshteinRolling(a, b), d);
  }
});

test('both DP versions agree on random strings', () => {
  const random = () => Array.from({ length: Math.floor(Math.random() * 9) },
    () => 'abcd'[Math.floor(Math.random() * 4)]).join('');
  for (let i = 0; i < 2000; i++) {
    const a = random(), b = random();
    assert.equal(levenshteinRolling(a, b), levenshteinFull(a, b), `${a} / ${b}`);
  }
});

test('brief example 1 (corrected)', () => {
  const d = dict({ amazon: 950, amazing: 700, amaze: 300, flipkart: 800 });
  assert.deepEqual(words(suggestOptimized('amazom', d)), ['amazon', 'amaze']);
});

test('brief example 2 (corrected)', () => {
  const d = dict({ bat: 100, car: 500, cart: 200, dog: 900 });
  assert.deepEqual(words(suggestOptimized('cat', d)), ['car', 'cart', 'bat']);
});

test('naive and optimized return the same suggestions; filter skips work', () => {
  const d = dict({ phone: 900, iphone: 800, phones: 500, headphones: 700, tv: 600 });
  const naive = suggestNaive('phne', d);
  const fast = suggestOptimized('phne', d);
  assert.deepEqual(fast.suggestions, naive.suggestions);
  assert.ok(fast.stats.dpCalculations < naive.stats.dpCalculations);
});

test('no suggestion for exact or hopeless queries', () => {
  const d = dict({ laptop: 500 });
  assert.equal(suggestOptimized('Laptop ', d).didYouMean, null);
  assert.equal(suggestOptimized('zzzzzz', d).didYouMean, null);
});
