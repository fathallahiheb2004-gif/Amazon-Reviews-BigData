# FastAPI integration

The app currently runs in **DEMO DATA** mode. The six overview totals and aggregate sentiment counts are verified project results; monthly counts/ratings and word results are illustrative fixtures. No backend has been implemented or connected.

## Connect the separate backend

Configure the frontend environment using `.env.example`:

```dotenv
VITE_API_BASE_URL=http://localhost:8000
VITE_DATA_SOURCE=api
```

Use a publicly reachable HTTPS backend address when deploying; `localhost` refers to each visitor’s computer. The backend must allow the app origin using CORS. Restart/redeploy after changing frontend environment variables. Live mode never falls back to demo data.

## Expected JSON contract

Response interfaces live in `src/services/types.ts`. The fetch adapter is `src/services/api.ts`; change response mapping there if the backend uses a different envelope or snake_case names.

- `GET /api/overview` → `{ totalReviews, totalProducts, monthlyRecords, positiveReviews, neutralReviews, negativeReviews, averageRating?, lastUpdated? }`. Never derive an overall average from monthly averages. `lastUpdated` is a backend-supplied display string.
- `GET /api/monthly-trends` → array of `{ month: "YYYY-MM", reviewCount, averageRating, positiveCount, neutralCount, negativeCount }`.
- `GET /api/sentiment` → `{ positive, neutral, negative }`.
- `GET /api/products/{productId}/word-frequency` → `{ items: [{ productId, word, frequency }], total, page, pageSize }`.
- `GET /api/products/{productId}/tfidf` → `{ items: [{ productId, word, tfidf }], total, page, pageSize }`.

Product responses need only their respective score field. Each view accesses that field alone. Shared `WordRecord` fixtures include both fields for convenience.

Query parameters: `from`, `to` (ISO date), `period` (`all`, `12m`, `6m`), `page` (1-based), `pageSize` (10), `sort` (`asc` or `desc`). Dates are inclusive. For `period`, use the most recent available data as the reference date. Ranking charts always show the top ten descending scores, independent of table pagination and sorting. Unknown products return an empty page, not fabricated data.

The browser communicates only with FastAPI. The Hadoop HDFS, MapReduce, Spark and Iceberg architecture is unchanged.
