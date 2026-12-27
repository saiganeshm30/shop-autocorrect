import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { suggestNaive, suggestOptimized } from '../src/suggest.js';

const english = createRequire(import.meta.url)('an-array-of-english-words');
const quick = process.argv.includes('--quick');
const SIZES = quick ? [1000, 10000] : [1000, 10000, 50000, 100000, 500000];
const QUERIES = 100;
const REPEATS = quick ? 1 : 5;
const T = 2;

// seeded random numbers, so every run uses the same data
let seed = 42;
function random() {
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const int = (n) => Math.floor(random() * n);
const pick = (list) => list[int(list.length)];
const letters = 'abcdefghijklmnopqrstuvwxyz';

const terms = ('amazon flipkart iphone samsung laptop charger headphones earphones keyboard ' +
  'monitor camera speaker backpack bottle television refrigerator microwave printer ' +
  'router tablet smartwatch bluetooth processor graphics compiler database server ' +
  'javascript python kubernetes firmware adapter projector scanner webcam joystick ' +
  'sneakers jacket trousers wallet sunglasses mattress pillow blender toaster kettle').split(' ');

// real words first (shuffled), then two-word compounds to reach 5,00,000
const pool = [...english];
for (let i = pool.length - 1; i > 0; i--) {
  const j = int(i + 1);
  [pool[i], pool[j]] = [pool[j], pool[i]];
}
const words = new Set([...terms, ...pool]);
while (words.size < SIZES.at(-1)) words.add(pick(english) + pick(english));
// frequencies are made up; product terms are treated as popular
const dictionary = [...words].map((word, i) => ({
  word, freq: i < terms.length ? 5000 + int(5000) : 1 + int(1000),
}));

function misspell(word, edits) {
  for (let e = 0; e < edits; e++) {
    const i = int(word.length), type = int(3);
    const c = pick(letters);
    if (type === 0) word = word.slice(0, i) + c + word.slice(i);      // insert
    else if (type === 1) word = word.slice(0, i) + word.slice(i + 1); // delete
    else word = word.slice(0, i) + c + word.slice(i + 1);             // substitute
  }
  return word;
}
const queries = Array.from({ length: QUERIES }, (_, n) => {
  if (n < 10) return { q: 'zqxj'.repeat(2 + int(4)), target: null }; // no correction
  const long = terms.filter((w) => w.length >= 10);
  const target = pick(n < 20 ? long : terms);
  return { q: misspell(target, 1 + int(2)), target };
});

// calculated size of the DP numbers (8 bytes each), not a heap measurement
function dpBytes(q, dict, optimized) {
  let max = 0;
  for (const { word } of dict) {
    if (optimized && Math.abs(word.length - q.length) > T) continue;
    const cells = optimized
      ? 2 * (Math.min(q.length, word.length) + 1)
      : (q.length + 1) * (word.length + 1);
    max = Math.max(max, cells * 8);
  }
  return max;
}

const rows = [];
for (const size of SIZES) {
  const dict = dictionary.slice(0, size);
  const out = {};
  for (const [name, fn] of [['naive', suggestNaive], ['optimized', suggestOptimized]]) {
    for (const { q } of queries.slice(0, 5)) fn(q, dict, T); // warm up
    let time = 0, dp = 0, filtered = 0, hits = 0, bytes = 0;
    const results = [];
    for (let r = 0; r < REPEATS; r++) {
      for (const { q, target } of queries) {
        const start = performance.now();
        const res = fn(q, dict, T);
        time += performance.now() - start;
        if (r > 0) continue; // counts are identical in every repeat
        dp += res.stats.dpCalculations;
        filtered += res.stats.filtered;
        if (target && res.suggestions.some((s) => s.word === target)) hits++;
        bytes = Math.max(bytes, dpBytes(q, dict, name === 'optimized'));
        results.push(res.suggestions);
      }
    }
    out[name] = {
      ms: time / (QUERIES * REPEATS), dp: dp / QUERIES, filtered: filtered / QUERIES,
      precision: hits / queries.filter((x) => x.target).length, bytes, results,
    };
    console.log(size, name, out[name].ms.toFixed(2), 'ms per query');
  }
  assert.deepEqual(out.optimized.results, out.naive.results); // same answers
  rows.push({ size, ...out });
}

const table = [
  `# Benchmark results (${QUERIES} queries, ${REPEATS} repeats, T=${T}, Node ${process.version})`, '',
  '| Words | Method | Avg ms | DP calcs/query | Filtered/query | DP memory (MB, calculated) | Precision@5 |',
  '|---|---|---|---|---|---|---|',
  ...rows.flatMap((r) => ['naive', 'optimized'].map((m) => {
    const x = r[m];
    return `| ${r.size} | ${m} | ${x.ms.toFixed(2)} | ${Math.round(x.dp)} | ${Math.round(x.filtered)} | ${(x.bytes / 1e6).toFixed(5)} | ${x.precision.toFixed(2)} |`;
  })), '',
  'Data: English words from an-array-of-english-words; large sizes are padded with two-word compounds, which are long and may flatter the length filter. Word frequencies are synthetic.',
];
writeFileSync(new URL('results.md', import.meta.url), table.join('\n'));

function chart(key, title, file) {
  const max = Math.max(...rows.map((r) => r.naive[key]));
  const x = (i) => 60 + i * (480 / Math.max(rows.length - 1, 1));
  const y = (v) => 260 - (v / max) * 220;
  const lines = [['naive', '#d33'], ['optimized', '#27a']].map(([m, c], n) =>
    `<polyline fill="none" stroke="${c}" stroke-width="3" points="${rows.map((r, i) => `${x(i)},${y(r[m][key])}`).join(' ')}"/>` +
    `<text x="70" y="${50 + n * 18}" fill="${c}">${m}</text>`).join('');
  const labels = rows.map((r, i) => `<text x="${x(i)}" y="280" text-anchor="middle">${r.size}</text>`).join('');
  writeFileSync(new URL(file, import.meta.url),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 300" font-family="sans-serif" font-size="12"><rect width="600" height="300" fill="white"/><text x="60" y="20">${title} (max ${max.toFixed(1)})</text><path d="M60 40V260H540" fill="none" stroke="black"/>${lines}${labels}</svg>`);
}
chart('ms', 'Average ms per query vs dictionary size', 'latency.svg');
chart('dp', 'DP calculations per query vs dictionary size', 'dp.svg');
