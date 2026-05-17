import { useEffect, useState } from 'react'
import { fetchDistinctDags } from '../api/bigquery'
import type { FilterConfig, ProjectConfig } from '../types/bq'

interface DAGSelectorProps {
  project: ProjectConfig
  filters: FilterConfig
  onChange: (filters: FilterConfig) => void
  onBack: () => void
  onContinue: () => void
}

export function DAGSelector({
  project,
  filters,
  onChange,
  onBack,
  onContinue,
}: DAGSelectorProps) {
  const [availableDags, setAvailableDags] = useState<string[]>([])
  const [loadingDags, setLoadingDags] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoadingDags(true)
    fetchDistinctDags(project).then((dags) => {
      if (!cancelled) {
        setAvailableDags(dags)
        setLoadingDags(false)
      }
    })
    return () => {
      cancelled = true
    }
  }, [project])

  const toggleDag = (dagId: string) => {
    const selected = filters.dagIds.includes(dagId)
      ? filters.dagIds.filter((d) => d !== dagId)
      : [...filters.dagIds, dagId]
    onChange({ ...filters, dagIds: selected })
  }

  return (
    <section className="card">
      <header className="card-header">
        <span className="step-badge">2</span>
        <div>
          <h2>DAG &amp; task selector</h2>
          <p>Filter jobs by Airflow labels from INFORMATION_SCHEMA.</p>
        </div>
      </header>

      <div className="form-section">
        <h3>airflow-dag-id</h3>
        {loadingDags ? (
          <p className="muted">Loading DAGs…</p>
        ) : (
          <div className="chip-group">
            {availableDags.map((dag) => (
              <button
                key={dag}
                type="button"
                className={`chip ${filters.dagIds.includes(dag) ? 'active' : ''}`}
                onClick={() => toggleDag(dag)}
              >
                {dag}
              </button>
            ))}
          </div>
        )}
        <span className="hint">
          {filters.dagIds.length === 0
            ? 'No selection = all DAGs'
            : `${filters.dagIds.length} selected`}
        </span>
      </div>

      <div className="form-grid">
        <label className="span-2">
          airflow-task-id filter
          <input
            type="text"
            placeholder="e.g. agg_revenue"
            value={filters.taskId}
            onChange={(e) => onChange({ ...filters, taskId: e.target.value })}
          />
        </label>
      </div>

      <footer className="card-footer split">
        <button type="button" className="btn ghost" onClick={onBack}>
          Back
        </button>
        <button type="button" className="btn primary" onClick={onContinue}>
          Continue to filters
        </button>
      </footer>
    </section>
  )
}
