import { useCallback, useState } from 'react'
import { fetchJobs } from '../api/bigquery'
import type { BQJob, DAGSummary, FilterConfig, ProjectConfig } from '../types/bq'

interface UseBQJobsResult {
  jobs: BQJob[]
  dagSummaries: DAGSummary[]
  loading: boolean
  error: string | null
  loadJobs: (config: ProjectConfig, filters: FilterConfig) => Promise<void>
}

export function useBQJobs(): UseBQJobsResult {
  const [jobs, setJobs] = useState<BQJob[]>([])
  const [dagSummaries, setDagSummaries] = useState<DAGSummary[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadJobs = useCallback(async (config: ProjectConfig, filters: FilterConfig) => {
    setLoading(true)
    setError(null)
    try {
      const result = await fetchJobs(config, filters)
      setJobs(result.rows)
      setDagSummaries(result.dagSummaries)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load jobs')
      setJobs([])
      setDagSummaries([])
    } finally {
      setLoading(false)
    }
  }, [])

  return { jobs, dagSummaries, loading, error, loadJobs }
}
