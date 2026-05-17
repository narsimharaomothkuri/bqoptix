# BQOptix

**Analyse BigQuery jobs, find slot hogs, fix them fast.**

BQOptix connects to a GCP project, reads BigQuery job history filtered by Airflow DAG labels (`airflow-dag-id`, `airflow-task-id`), and surfaces duration, data scanned, slot usage, and Claude-powered optimization hints.

## Stack

- React + TypeScript + Vite
- BigQuery REST API (`INFORMATION_SCHEMA.JOBS_BY_PROJECT`)
- Anthropic Claude API for SQL optimization suggestions

## Quick start

```bash
cp .env.example .env
npm install
npm run dev
```

Open the app, enter a GCP project ID, and walk through the 4-step wizard. Without a BigQuery access token, the app uses realistic mock Airflow job data.

## Environment

| Variable | Description |
|---|---|
| `VITE_GCP_CLIENT_ID` | OAuth client ID (future OAuth flow) |
| `VITE_BQ_API_BASE` | BigQuery API base URL |
| `VITE_CLAUDE_API_KEY` | Anthropic API key for optimization panel |
| `VITE_DEFAULT_REGION` | Default region dataset (`region-us`) |

## Auth

- **OAuth 2.0** — paste an access token to query live
- **Service Account** — bearer token from SA key
- **ADC** — uses token when available; mock data otherwise

## Project structure

```
src/
├── api/           bigquery.ts, claude.ts
├── components/    wizard + dashboard UI
├── hooks/         useBQJobs, useOptimization
└── types/         shared TypeScript types
```

## Milestones

- [x] Multi-step wizard UI
- [x] Mock + live BigQuery query layer
- [x] Jobs table, DAG bar chart, duration vs data chart
- [x] Optimization panel (Claude + mock fallback)
- [ ] Full GCP OAuth flow
- [ ] CSV / Looker Studio export
- [ ] Cloud Run / Vercel deploy

*BQOptix — find the slow, fix the waste.*
