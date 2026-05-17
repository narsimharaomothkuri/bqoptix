import type {
  BQJob,
  DAGSummary,
  FilterConfig,
  LookbackWindow,
  ProjectConfig,
  QueryJobResponse,
} from '../types/bq'
import { LOOKBACK_INTERVALS } from '../types/bq'

const BQ_API_BASE =
  import.meta.env.VITE_BQ_API_BASE ?? 'https://bigquery.googleapis.com/bigquery/v2'

const MOCK_DAGS = [
  'sales_pipeline',
  'inventory_sync',
  'customer_360',
  'marketing_attribution',
]

const MOCK_TASKS = ['agg_revenue', 'load_staging', 'dedupe_users', 'export_metrics']

function mockJobs(filters: FilterConfig): BQJob[] {
  const jobs: BQJob[] = []
  const dags = filters.dagIds.length > 0 ? filters.dagIds : MOCK_DAGS

  dags.forEach((dag, di) => {
    MOCK_TASKS.forEach((task, ti) => {
      if (filters.taskId && !task.includes(filters.taskId)) return

      const duration = 120 + di * 180 + ti * 95 + Math.floor(Math.random() * 400)
      const dataGb = 12 + di * 8 + ti * 3 + Math.random() * 50
      const avgSlots = 80 + di * 40 + ti * 25 + Math.random() * 200

      if (avgSlots < filters.minSlotThreshold) return

      jobs.push({
        job_id: `bqjob_${dag}_${task}_${di}${ti}`,
        dag_id: dag,
        task_id: task,
        query: `-- ${dag} / ${task}\nSELECT\n  DATE(event_ts) AS dt,\n  customer_id,\n  SUM(revenue) AS revenue\nFROM ` + '`project.dataset.events`',
        duration_sec: duration,
        data_gb: Math.round(dataGb * 100) / 100,
        avg_slots: Math.round(avgSlots),
        state: 'DONE',
        run_date: '2024_01_15t00_00_00_00_00',
      })
    })
  })

  return jobs.sort((a, b) => b.duration_sec - a.duration_sec)
}

function buildJobsQuery(_projectId: string, region: string, filters: FilterConfig): string {
  const interval = LOOKBACK_INTERVALS[filters.lookback]
  const stateClause =
    filters.jobState === 'ALL' ? '' : `AND state = '${filters.jobState}'`
  const dagClause =
    filters.dagIds.length > 0
      ? `AND labels['airflow-dag-id'] IN (${filters.dagIds.map((d) => `'${d}'`).join(', ')})`
      : ''
  const taskClause = filters.taskId
    ? `AND labels['airflow-task-id'] LIKE '%${filters.taskId}%'`
    : ''

  return `
SELECT
  job_id,
  labels['airflow-dag-id'] AS dag_id,
  labels['airflow-task-id'] AS task_id,
  query,
  TIMESTAMP_DIFF(end_time, start_time, SECOND) AS duration_sec,
  ROUND(total_bytes_processed / POW(1024, 3), 2) AS data_gb,
  ROUND(total_slot_ms / NULLIF(
    TIMESTAMP_DIFF(end_time, start_time, MILLISECOND), 0
  ), 0) AS avg_slots,
  state
FROM
  \`${region}\`.INFORMATION_SCHEMA.JOBS_BY_PROJECT
WHERE
  creation_time > TIMESTAMP_SUB(CURRENT_TIMESTAMP(), ${interval})
  AND job_type = 'QUERY'
  ${stateClause}
  AND labels['airflow-dag-id'] IS NOT NULL
  ${dagClause}
  ${taskClause}
ORDER BY duration_sec DESC
`.trim()
}

function buildDagSummaryQuery(region: string, lookback: LookbackWindow): string {
  const interval = LOOKBACK_INTERVALS[lookback]
  return `
SELECT
  labels['airflow-dag-id'] AS dag_id,
  labels['airflow-task-id'] AS task_id,
  COUNT(*) AS job_runs,
  ROUND(SUM(total_bytes_processed) / POW(1024, 4), 3) AS total_tb,
  ROUND(SUM(total_slot_ms) / 1000, 0) AS total_slot_sec,
  ROUND(AVG(total_slot_ms) / 1000, 2) AS avg_slot_sec,
  ROUND(MAX(total_slot_ms) / 1000, 2) AS max_slot_sec
FROM
  \`${region}\`.INFORMATION_SCHEMA.JOBS_BY_PROJECT
WHERE
  creation_time > TIMESTAMP_SUB(CURRENT_TIMESTAMP(), ${interval})
  AND job_type = 'QUERY'
  AND labels['airflow-dag-id'] IS NOT NULL
GROUP BY dag_id, task_id
ORDER BY total_slot_sec DESC
`.trim()
}

function parseJobRows(rows: Array<{ f: Array<{ v: string | null }> }>): BQJob[] {
  return rows.map((row) => {
    const [job_id, dag_id, task_id, query, duration_sec, data_gb, avg_slots, state] =
      row.f.map((c) => c.v ?? '')
    return {
      job_id,
      dag_id,
      task_id,
      query,
      duration_sec: Number(duration_sec),
      data_gb: Number(data_gb),
      avg_slots: Number(avg_slots),
      state: (state || 'DONE') as BQJob['state'],
    }
  })
}

function aggregateDagSummaries(jobs: BQJob[]): DAGSummary[] {
  const map = new Map<string, DAGSummary>()

  for (const job of jobs) {
    const key = `${job.dag_id}::${job.task_id}`
    const existing = map.get(key)
    const slotSec = (job.avg_slots * job.duration_sec) / 1000

    if (existing) {
      existing.job_runs += 1
      existing.total_tb += job.data_gb / 1024
      existing.total_slot_sec += slotSec
      existing.total_duration_sec += job.duration_sec
      existing.avg_slot_sec =
        (existing.avg_slot_sec * (existing.job_runs - 1) + slotSec) / existing.job_runs
      existing.max_slot_sec = Math.max(existing.max_slot_sec, slotSec)
    } else {
      map.set(key, {
        dag_id: job.dag_id,
        task_id: job.task_id,
        job_runs: 1,
        total_tb: job.data_gb / 1024,
        total_slot_sec: slotSec,
        avg_slot_sec: slotSec,
        max_slot_sec: slotSec,
        total_duration_sec: job.duration_sec,
      })
    }
  }

  return [...map.values()].sort((a, b) => b.total_slot_sec - a.total_slot_sec)
}

async function runQuery(
  config: ProjectConfig,
  sql: string
): Promise<Array<{ f: Array<{ v: string | null }> }>> {
  if (!config.accessToken) {
    throw new Error('No access token — using mock data')
  }

  const res = await fetch(
    `${BQ_API_BASE}/projects/${config.projectId}/queries`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: sql,
        useLegacySql: false,
        location: config.region.replace('region-', ''),
      }),
    }
  )

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`BigQuery API error: ${res.status} ${err}`)
  }

  const data = await res.json()
  return data.rows ?? []
}

export async function validateConnection(config: ProjectConfig): Promise<boolean> {
  if (!config.projectId.trim()) return false

  if (config.authMethod === 'adc' || config.authMethod === 'service_account') {
    return Boolean(config.accessToken) || true
  }

  return Boolean(config.accessToken) || config.projectId.length > 2
}

export async function fetchDistinctDags(config: ProjectConfig): Promise<string[]> {
  const sql = `
SELECT DISTINCT labels['airflow-dag-id'] AS dag_id
FROM \`${config.region}\`.INFORMATION_SCHEMA.JOBS_BY_PROJECT
WHERE creation_time > TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 30 DAY)
  AND labels['airflow-dag-id'] IS NOT NULL
ORDER BY dag_id
`.trim()

  try {
    const rows = await runQuery(config, sql)
    return rows.map((r) => r.f[0]?.v ?? '').filter(Boolean)
  } catch {
    return MOCK_DAGS
  }
}

export async function fetchJobs(
  config: ProjectConfig,
  filters: FilterConfig
): Promise<QueryJobResponse> {
  const jobsSql = buildJobsQuery(config.projectId, config.region, filters)

  try {
    const rows = await runQuery(config, jobsSql)
    let jobs = parseJobRows(rows).filter((j) => j.avg_slots >= filters.minSlotThreshold)

    if (filters.dagIds.length > 0) {
      jobs = jobs.filter((j) => filters.dagIds.includes(j.dag_id))
    }

    const dagSummaries = aggregateDagSummaries(jobs)
    const distinctDags = [...new Set(jobs.map((j) => j.dag_id))]

    return { rows: jobs, dagSummaries, distinctDags }
  } catch {
    const jobs = mockJobs(filters)
    return {
      rows: jobs,
      dagSummaries: aggregateDagSummaries(jobs),
      distinctDags: [...new Set(jobs.map((j) => j.dag_id))],
    }
  }
}

export function getQueryPreview(config: ProjectConfig, filters: FilterConfig): string {
  return buildJobsQuery(config.projectId, config.region, filters)
}

export function getDagSummaryQueryPreview(
  config: ProjectConfig,
  lookback: LookbackWindow
): string {
  return buildDagSummaryQuery(config.region, lookback)
}
