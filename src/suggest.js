import { levenshteinFull, levenshteinRolling } from './levenshtein.js';

// dictionary: [{ word, freq }] with lowercase words
function search(query, dictionary, maxDistance, limit, distance, useLengthFilter) {
  const q = query.trim().toLowerCase();
  const matches = [];
  let dpCalculations = 0;
  let filtered = 0;

  for (const { word, freq } of dictionary) {
    if (useLengthFilter && Math.abs(word.length - q.length) > maxDistance) {
      filtered++;
      continue;
    }
    dpCalculations++;
    const editDistance = distance(q, word);
    if (editDistance <= maxDistance) matches.push({ word, freq, editDistance });
  }

  // closest first, then most popular, then alphabetical so results are repeatable
  matches.sort((x, y) =>
    x.editDistance - y.editDistance || y.freq - x.freq || x.word.localeCompare(y.word));

  const suggestions = matches.slice(0, limit);
  const top = suggestions[0];
  // no "Did you mean?" when the query is already a dictionary word
  const didYouMean = top && top.editDistance > 0 ? top.word : null;

  return { suggestions, didYouMean, stats: { dpCalculations, filtered } };
}

export const suggestNaive = (query, dictionary, maxDistance = 2, limit = 5) =>
  search(query, dictionary, maxDistance, limit, levenshteinFull, false);

export const suggestOptimized = (query, dictionary, maxDistance = 2, limit = 5) =>
  search(query, dictionary, maxDistance, limit, levenshteinRolling, true);
