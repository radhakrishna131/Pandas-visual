# Well-Structured DataFrames

Learn **pandas** by watching it run: every step animates input DataFrames (with explicit `Index` gutters and `dtypes`), the transformed result DataFrame, and the downstream app or chart output side by side.

## Curriculum

**9 chapters · 50 lessons · 80+ interactive steps**

1. **DataFrames, Series & Indexes** — `app-df`, `df-anatomy`, `select-assign`, `loc-iloc`, `at-iat`, `set-reset-index`
2. **Filtering, Missing Data & Types** — `boolean-masks`, `nan-null`, `dropna-fillna`, `dtypes-dates`, `where-np`, `df-where-mask`
3. **Index Alignment & Reshaping** — `index-alignment`, `reindex-diff`, `melt-pivot`, `sort-head`, `drop-duplicates`
4. **Merging & Concatenating** — `merge-inner`, `merge-left-outer`, `merge-anti-semi`, `row-explosion`, `concat-axis`, `merge-asof`
5. **GroupBy, Aggregation & Windows** — `groupby-agg`, `groupby-dropna`, `groupby-filter`, `groupby-transform`, `window-rolling`, `rank-top-n`
6. **Views, Copies & Performance** — `views-copies`, `copy-on-write`, `vectorization`, `eval-query-perf`, `method-chaining`
7. **Strings, Dates & Time Series** — `str-methods`, `str-split-extract`, `dt-accessor`, `datetime-resample`, `rolling-time`, `timezones-tz`
8. **MultiIndex & Advanced Reshaping** — `multiindex-basics`, `multiindex-xs`, `stack-unstack`, `explode-lists`, `pivot-table`
9. **I/O, Memory & Production Pipelines** — `read-csv-types`, `csv-vs-parquet`, `json-normalize`, `memory-category`, `production-pipeline`

## Run Locally

Requires Node.js (zero external dependencies):

```bash
node server.mjs
```

Then open `http://127.0.0.1:4173/app-df/1`.

## Test

```bash
npm test
```

## Keyboard Shortcuts

- `←` / `→` — Previous / next step
- `[` — Toggle course drawer
- `Cmd/Ctrl + K` or `/` — Search lessons & methods
- `P` — Autoplay steps
- `R` — Replay step animation
- `F` — Fit canvas to screen
