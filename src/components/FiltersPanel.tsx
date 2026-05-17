import type { FilterConfig, JobState, LookbackWindow } from '../types/bq'

interface FiltersPanelProps {
  filters: FilterConfig
  onChange: (filters: FilterConfig) => void
  onBack: () => void
  onAnalyze: () => void
  loading?: boolean
}

export function FiltersPanel({
  filters,
  onChange,
  onBack,
  onAnalyze,
  loading,
}: FiltersPanelProps) {
  const update = <K extends keyof FilterConfig>(key: K, value: FilterConfig[K]) => {
    onChange({ ...filters, [key]: value })
  }

  return (
    <section className="card">
      <header className="card-header">
        <span className="step-badge">3</span>
        <div>
          <h2>Filters</h2>
          <p>Refine the job window and slot threshold before analysis.</p>
        </div>
      </header>

      <div className="form-grid three-col">
        <label>
          Lookback window
          <select
            value={filters.lookback}
            onChange={(e) => update('lookback', e.target.value as LookbackWindow)}
          >
            <option value="24h">24 hours</option>
            <option value="7d">7 days</option>
            <option value="30d">30 days</option>
            <option value="90d">90 days</option>
          </select>
        </label>

        <label>
          Job state
          <select
            value={filters.jobState}
            onChange={(e) => update('jobState', e.target.value as JobState)}
          >
            <option value="DONE">DONE</option>
            <option value="RUNNING">RUNNING</option>
            <option value="ALL">ALL</option>
          </select>
        </label>

        <label>
          Min slot threshold
          <input
            type="number"
            min={0}
            step={10}
            value={filters.minSlotThreshold}
            onChange={(e) => update('minSlotThreshold', Number(e.target.value))}
          />
        </label>
      </div>

      <footer className="card-footer split">
        <button type="button" className="btn ghost" onClick={onBack} disabled={loading}>
          Back
        </button>
        <button type="button" className="btn primary" onClick={onAnalyze} disabled={loading}>
          {loading ? 'Loading jobs…' : 'Run analysis'}
        </button>
      </footer>
    </section>
  )
}
