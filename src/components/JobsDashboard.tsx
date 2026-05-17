import { useState } from 'react'
import type { BQJob, DAGSummary, DashboardView } from '../types/bq'
import { DAGsBar } from './DAGsBar'
import { DurationChart } from './DurationChart'
import { JobsTable } from './JobsTable'

interface JobsDashboardProps {
  jobs: BQJob[]
  dagSummaries: DAGSummary[]
  projectId: string
  loading: boolean
  error: string | null
  onOptimize: (job: BQJob) => void
  onExplain: (job: BQJob) => void
  onBack: () => void
}

const VIEWS: { id: DashboardView; label: string }[] = [
  { id: 'jobs', label: 'Jobs table' },
  { id: 'dags', label: 'DAGs bar' },
  { id: 'chart', label: 'Duration vs data' },
]

export function JobsDashboard({
  jobs,
  dagSummaries,
  projectId,
  loading,
  error,
  onOptimize,
  onExplain,
  onBack,
}: JobsDashboardProps) {
  const [view, setView] = useState<DashboardView>('jobs')

  const totalDuration = jobs.reduce((s, j) => s + j.duration_sec, 0)
  const totalData = jobs.reduce((s, j) => s + j.data_gb, 0)

  return (
    <section className="dashboard">
      <header className="dashboard-header">
        <div>
          <span className="step-badge">4</span>
          <h2>Analysis dashboard</h2>
          <p className="muted">
            {projectId} · {jobs.length} jobs · {Math.round(totalData)} GB scanned
          </p>
        </div>
        <button type="button" className="btn ghost" onClick={onBack}>
          ← Reconfigure
        </button>
      </header>

      <div className="stats-row">
        <StatCard label="Jobs" value={String(jobs.length)} />
        <StatCard label="Total runtime" value={`${Math.round(totalDuration / 60)} min`} />
        <StatCard label="Data scanned" value={`${totalData.toFixed(1)} GB`} />
        <StatCard label="DAG groups" value={String(dagSummaries.length)} />
      </div>

      <div className="toolbar">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            className={`toolbar-btn ${view === v.id ? 'active' : ''}`}
            onClick={() => setView(v.id)}
          >
            {v.label}
          </button>
        ))}
      </div>

      {loading && <p className="loading-text">Loading BigQuery jobs…</p>}
      {error && <p className="error-text">{error}</p>}

      {!loading && (
        <div className="dashboard-view">
          {view === 'jobs' && (
            <JobsTable jobs={jobs} onOptimize={onOptimize} onExplain={onExplain} />
          )}
          {view === 'dags' && <DAGsBar summaries={dagSummaries} />}
          {view === 'chart' && <DurationChart jobs={jobs} />}
        </div>
      )}
    </section>
  )
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat-card">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
    </div>
  )
}
