import express from 'express';
import { readFileSync } from 'node:fs';
import { suggestOptimized } from './suggest.js';

// loaded once at startup, not on every request
const dictionary = JSON.parse(
  readFileSync(new URL('../data/dictionary.json', import.meta.url), 'utf8'));

export const app = express();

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
