# Shop AutoCorrect

"Did you mean?" spelling correction for e-commerce product search.

![Search page suggesting "headphones" for "hedphones"](screenshot.png)

## Problem
Shoppers mistype product names (`hedphones`, `labtop`). The app suggests the closest dictionary words and lets the user choose. It never auto-corrects silently. It models the edit-distance part of spell correction, not any company's production search.

## Algorithm
**Levenshtein distance** is the fewest insertions, deletions and substitutions that turn one word into another. Dynamic programming fits because the same prefix pairs recur, so each is solved once:

`D[i][j] = min(D[i-1][j] + 1, D[i][j-1] + 1, D[i-1][j-1] + cost)`, where `cost` is 0 if the letters match, else 1.

Two optimizations:
- **Length filter:** if two lengths differ by more than T, the distance must exceed T, so the word is skipped.
- **Rolling rows:** each row depends only on the previous one, so two rows are enough.

Results are ranked by distance, then frequency, then alphabetically.

## Complexity
M = query length, L = word length, V = dictionary size.

| | Naive | Optimized |
|---|---|---|
| Distance calculations (worst case) | O(V·M·L) | O(V·M·L) |
| DP memory per comparison | O(M·L) | O(min(M,L)) |

Sorting the K matches adds O(K log K).

## Benchmark
Average latency per query, T = 2, 100 queries, 5 repeats.

| Words | Naive (ms) | Optimized (ms) | Speedup |
|---|---|---|---|
| 1,000 | 2.25 | 0.59 | 3.8x |
| 10,000 | 21.74 | 6.12 | 3.6x |
| 50,000 | 110.61 | 26.80 | 4.1x |
| 1,00,000 | 207.11 | 53.82 | 3.8x |
| 5,00,000 | 1246.20 | 199.77 | 6.2x |

Full metrics (DP calculations, filtered words, memory, Precision@5): [benchmark/results.md](benchmark/results.md)

![Latency graph](benchmark/latency.svg)
![DP calculations graph](benchmark/dp.svg)

**Caveats**
- Large sizes are padded with long two-word compounds, which may flatter the length filter.
- Word frequencies are made up, and test queries target the popular words, so Precision@5 is optimistic.
- DP memory is calculated from table sizes, not measured.

## Trade-offs and limitations
- A linear scan is simple but still visits every word. A BK-tree or early exit could help (not built).
- Swapped letters (`recieve`) count as 2 edits. Damerau-Levenshtein would count 1.
- Only product words have distinct frequencies; other English words tie and sort alphabetically.
- A correctly spelled but wrong word gets no suggestion, since there is no context model.

## Run it
Needs Node.js 20 or later.

```
npm install
npm start
```
Open http://localhost:3000. API: `GET /suggest?q=amazom&maxDistance=2`

```
npm test
npm run bench
```
On Windows PowerShell, use `npm.cmd` if scripts are blocked.

Built with Node.js, Express and React.
