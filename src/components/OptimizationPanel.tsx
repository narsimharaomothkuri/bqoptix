import type { BQJob, OptimizationResult } from '../types/bq'

interface OptimizationPanelProps {
  job: BQJob | null
  loading: boolean
  error: string | null
  result: OptimizationResult | string | null
  mode: 'optimize' | 'explain' | null
  onClose: () => void
}

function isStructured(result: OptimizationResult | string): result is OptimizationResult {
  return typeof result === 'object' && result !== null && 'partition' in result
}

export function OptimizationPanel({
  job,
  loading,
  error,
  result,
  mode,
  onClose,
}: OptimizationPanelProps) {
  if (!job) return null

  return (
    <aside className="optimization-panel">
      <header className="opt-header">
        <div>
          <h3>{mode === 'explain' ? 'Slow run analysis' : 'Optimization suggestions'}</h3>
          <p className="muted">
            {job.dag_id} / {job.task_id} · {job.job_id}
          </p>
        </div>
        <button type="button" className="btn icon" onClick={onClose} aria-label="Close">
          ×
        </button>
      </header>

      {loading && <p className="loading-text">Asking Claude…</p>}
      {error && <p className="error-text">{error}</p>}

      {result && !loading && (
        <div className="opt-body">
          {mode === 'explain' || typeof result === 'string' ? (
            <pre className="explain-text">{typeof result === 'string' ? result : result.raw}</pre>
          ) : isStructured(result) ? (
            <dl className="opt-sections">
              <OptSection title="Partition" content={result.partition} />
              <OptSection title="Clustering" content={result.clustering} />
              <OptSection title="SELECT *" content={result.selectStar} />
              <OptSection title="Approximate functions" content={result.approximate} />
              <OptSection title="Materialization" content={result.materialization} />
            </dl>
          ) : null}
        </div>
      )}
    </aside>
  )
}

function OptSection({ title, content }: { title: string; content: string }) {
  if (!content) return null
  return (
    <>
      <dt>{title}</dt>
      <dd>{content}</dd>
    </>
  )
}
