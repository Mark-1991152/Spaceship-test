# LogiSense — AI-Powered Logistics Analytics Dashboard


## Setup

### Prerequisites
- Node.js 18+
- PostgreSQL (local or [Supabase](https://supabase.com) free tier)
- OpenAI API key

### 1. Clone & install

```bash
git clone https://git@github.com:Mark-1991152/Spaceship.git
cd logistics-dashboard
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
DATABASE_URL="postgresql://postgres:1999@localhost:5432/logistics_test"
OPENAI_API_KEY="sk-..."
```

### 3. Set up the database

```bash
npx prisma migrate dev --name init
```

### 4. Seed the dataset

Place `mock_logistics_data.csv` in the `data/` folder, then:

```bash
npm run db:seed
```

### 5. Run locally

```bash
npm run dev
```

Visit `http://localhost:3000`

### Key Design Decisions

**1. Parameterized queries, not AI-generated SQL**

The AI never writes or executes raw SQL. Instead, `analytics.ts` defines a fixed catalog of `QueryType` options (e.g. `carrier_delay_rate`, `volume_over_time`). The AI picks a query type and optionally fills in structured parameters like `months` or `carrier`. This eliminates injection risk and makes results auditable.

**2. OpenAI tool use for orchestration**

The AI is connected to two tools via the OpenAI function-calling API. On each user question, the model selects and calls the correct tool with structured arguments. The data comes back from the database; the model's second call is only for summarization — never for fabricating numbers.

**3. All data read-only**

No write operations exist anywhere. Prisma is used in query-only mode.

**4. Explainability built-in**

Every AI response includes an expandable "Query explanation & data" panel showing: the named query that ran, any filters applied, the methodology (for forecasts), and the underlying rows returned.

---

## AI Approach

### How questions are interpreted

Each user message is sent to `gpt-4o-mini` with a system prompt describing the dataset (400 orders, 2025, 9 carriers, 5 regions, 8 product categories) and strict rules:

- **Must** call a tool before answering any data question
- **Must not** generate statistics without computation
- Redirects off-topic questions politely

### How tools are selected

Two tools are registered:

| Tool | Triggers |
|---|---|
| `run_analytics_query` | Questions about orders, delays, carriers, KPIs, regions, warehouses, delivery times |
| `run_forecast` | Questions about future demand, inventory planning, predictions |

The model picks the tool and provides structured `queryType` + `params` arguments. Execution happens deterministically in `analytics.ts` or `forecasting.ts`.

---

## Forecasting

**Method:** Exponential smoothing (α=0.3) on monthly order quantities per product category.

**Process:**
1. Aggregate historical orders by category and month
2. Apply exponential smoothing to smooth noise
3. Extrapolate trend from last two smoothed values
4. Project N months forward
5. Add 20% safety buffer for inventory recommendation

**Why exponential smoothing?** It's one of the simplest reliable methods for time series with no seasonality model required, interpretable, and correctly scoped for a ~400-row dataset with 12 months of history.

---

## Assumptions & Limitations

- **Dataset size:** 400 rows is small for statistical forecasting. Results are directionally correct but confidence intervals are not shown.
- **No authentication:** The app is open. For production, add NextAuth or Supabase Auth.
- **No query caching:** Each dashboard load re-queries the database. Redis caching would improve performance.
- **Supported query types are fixed:** The AI can only run queries from the predefined catalog. Highly specific filters (e.g. "orders from Chicago to Austin by FedEx in March") are not supported without adding a new query type.
- **Forecasting is per-category only:** SKU-level forecasting is not supported (355 SKUs with ~1 order each provide no meaningful signal).
- **Dates are all 2025:** Time range filters use the dataset's actual date range.

---

## Future Improvements

- **Query caching** with Redis or in-memory store for dashboard charts
- **Auth** with NextAuth + role-based access (analyst vs viewer)
- **Query history** persisted per user
- **More query types** — e.g. client-level breakdown, promo impact analysis
- **Ambiguous query handling** — ask for clarification before running
- **Seasonal decomposition** for more accurate forecasting with more data
- **Export** — download chart data as CSV
- **Tests** — unit tests for analytics.ts, forecasting.ts; integration tests for API routes

---

## AI Usage Disclosure

I used Claude to help plan the architecture, design the query catalog structure, and review the forecasting algorithm. All code was written, reviewed, and adapted by me. The dataset was provided as part of the assignment.

---

## Evaluation Checklist

| Requirement | Status |
|---|---|
| Dashboard with 5+ KPIs | ✅ 6 KPIs |
| 2+ charts | ✅ 4 charts on dashboard |
| Natural language queries | ✅ AI chat interface |
| Dynamic chart generation | ✅ Auto chart type selection |
| Explainability | ✅ Query panel with filters + data |
| AI orchestration (tools, not hallucination) | ✅ OpenAI function calling |
| Forecasting with visualization | ✅ Exponential smoothing + ComposedChart |
| Inventory recommendation | ✅ +20% buffer on forecast |
| Methodology explanation | ✅ Shown in explainability panel |
| README | ✅ This file |
