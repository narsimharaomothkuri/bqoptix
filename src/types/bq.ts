export type AuthMethod = 'oauth' | 'service_account' | 'adc'

export type LookbackWindow = '24h' | '7d' | '30d' | '90d'

export type JobState = 'DONE' | 'RUNNING' | 'ALL'

export type DashboardView = 'jobs' | 'dags' | 'chart'

export interface ProjectConfig {
  authMethod: AuthMethod
  projectId: string
  region: string
  accessToken?: string
}

export interface FilterConfig {
  lookback: LookbackWindow
  jobState: JobState
  minSlotThreshold: number
  dagIds: string[]
  taskId: string
}

export interface BQJob {
  job_id: string
  dag_id: string
  task_id: string
  query: string
  duration_sec: number
  data_gb: number
  avg_slots: number
  state: 'DONE' | 'RUNNING' | 'PENDING'
  run_date?: string
}

export interface DAGSummary {
  dag_id: string
  task_id: string
  job_runs: number
  total_tb: number
  total_slot_sec: number
  avg_slot_sec: number
  max_slot_sec: number
  total_duration_sec: number
}

export interface OptimizationResult {
  partition: string
  clustering: string
  selectStar: string
  approximate: string
  materialization: string
  raw?: string
}

export interface QueryJobResponse {
  rows: BQJob[]
  dagSummaries: DAGSummary[]
  distinctDags: string[]
}

export const LOOKBACK_INTERVALS: Record<LookbackWindow, string> = {
  '24h': 'INTERVAL 1 DAY',
  '7d': 'INTERVAL 7 DAY',
  '30d': 'INTERVAL 30 DAY',
  '90d': 'INTERVAL 90 DAY',
}

export const REGIONS = [
  'region-us',
  'region-eu',
  'region-asia-northeast1',
  'region-asia-south1',
] as const
