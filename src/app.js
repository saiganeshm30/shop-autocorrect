import express from 'express';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { suggestNaive, suggestOptimized } from './suggest.js';

// loaded once at startup, not on every request
const products = JSON.parse(
  readFileSync(new URL('../data/dictionary.json', import.meta.url), 'utf8'));
const english = createRequire(import.meta.url)('an-array-of-english-words');
const known = new Set(products.map((p) => p.word));
// product words keep their popularity; other English words rank below them
const dictionary = [
  ...products,
  ...english.filter((w) => !known.has(w)).map((word) => ({ word, freq: 1 })),
];

export const app = express();
app.use(express.static(fileURLToPath(new URL('../public', import.meta.url))));

app.get('/suggest', (req, res) => {
  const { q, maxDistance = '2' } = req.query;

  if (typeof q !== 'string' || !q.trim() || q.length > 50) {
    return res.status(400).json({ error: 'q is required (1 to 50 characters)' });
  }
  // a small limit keeps one request from matching most of the dictionary
  if (!['0', '1', '2', '3'].includes(maxDistance)) {
    return res.status(400).json({ error: 'maxDistance must be 0, 1, 2 or 3' });
  }

  res.json({ query: q, ...suggestOptimized(q, dictionary, Number(maxDistance)) });
});

// reads the table the benchmark script wrote, so the page shows measured numbers
app.get('/benchmark', (req, res) => {
  try {
    const text = readFileSync(new URL('../benchmark/results.md', import.meta.url), 'utf8');
    const rows = text.split(/\r?\n/).filter((line) => /^\| \d/.test(line)).map((line) => {
      const [words, method, ms, dp, filtered, mb, precision] = line.split('|').slice(1, -1).map((c) => c.trim());
      return { words: +words, method, ms: +ms, dp: +dp, filtered: +filtered, mb: +mb, precision };
    });
    if (!rows.length) throw new Error('empty');
    res.json(rows);
  } catch {
    res.status(404).json({ error: 'No results yet. Run: npm run bench' });
  }
});

// runs both methods on the same query so the difference can be seen live
app.get('/compare', (req, res) => {
  const { q } = req.query;
  if (typeof q !== 'string' || !q.trim() || q.length > 50) {
    return res.status(400).json({ error: 'q is required (1 to 50 characters)' });
  }
  const run = (search) => {
    const start = performance.now();
    const { suggestions, stats } = search(q, dictionary, 2);
    return { ms: performance.now() - start, words: suggestions.map((x) => x.word), ...stats };
  };
  res.json({ size: dictionary.length, naive: run(suggestNaive), optimized: run(suggestOptimized) });
});

const catalogue = JSON.parse(
  readFileSync(new URL('../data/products.json', import.meta.url), 'utf8'));

// sample products whose name contains every word of the query
app.get('/products', (req, res) => {
  const { q } = req.query;
  if (typeof q !== 'string' || !q.trim() || q.length > 50) {
    return res.status(400).json({ error: 'q is required (1 to 50 characters)' });
  }
  const terms = q.trim().toLowerCase().split(/\s+/);
  res.json(catalogue.filter(({ name }) => {
    const words = name.toLowerCase().split(' ');
    return terms.every((t) => words.includes(t));
  }));
});
