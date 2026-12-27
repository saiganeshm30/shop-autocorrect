# Benchmark results (100 queries, 5 repeats, T=2, Node v26.15.1)

| Words | Method | Avg ms | DP calcs/query | Filtered/query | DP memory (MB, calculated) | Precision@5 |
|---|---|---|---|---|---|---|
| 1000 | naive | 2.25 | 1000 | 0 | 0.00286 | 1.00 |
| 1000 | optimized | 0.59 | 523 | 477 | 0.00027 | 1.00 |
| 10000 | naive | 21.74 | 10000 | 0 | 0.00299 | 1.00 |
| 10000 | optimized | 6.12 | 5146 | 4854 | 0.00027 | 1.00 |
| 50000 | naive | 110.61 | 50000 | 0 | 0.00354 | 0.99 |
| 50000 | optimized | 26.80 | 25679 | 24321 | 0.00027 | 0.99 |
| 100000 | naive | 207.11 | 100000 | 0 | 0.00394 | 0.99 |
| 100000 | optimized | 53.82 | 51429 | 48571 | 0.00027 | 0.99 |
| 500000 | naive | 1246.20 | 500000 | 0 | 0.00612 | 0.98 |
| 500000 | optimized | 199.77 | 147595 | 352405 | 0.00027 | 0.98 |

Data: English words from an-array-of-english-words; large sizes are padded with two-word compounds, which are long and may flatter the length filter. Word frequencies are synthetic.