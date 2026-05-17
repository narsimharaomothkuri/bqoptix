import { Fragment, useState } from 'react'
import type { BQJob } from '../types/bq'
import { BADGE_COLORS, formatDuration, getDurationBadge } from '../utils/format'

interface JobsTableProps {
  jobs: BQJob[]
  onOptimize: (job: BQJob) => void
  onExplain: (job: BQJob) => void
}

export function JobsTable({ jobs, onOptimize, onExplain }: JobsTableProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null)

  if (jobs.length === 0) {
    return <p className="empty-state">No jobs match your filters.</p>
  }

  return (
    <div className="table-wrap">
      <table className="jobs-table">
        <thead>
          <tr>
            <th />
            <th>Job ID</th>
            <th>DAG</th>
            <th>Task</th>
            <th>Duration</th>
            <th>Data</th>
            <th>Avg slots</th>
            <th>State</th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((job) => {
            const badge = getDurationBadge(job.duration_sec)
            const expanded = expandedId === job.job_id
            return (
              <Fragment key={job.job_id}>
                <tr
                  className={expanded ? 'expanded' : ''}
                  onClick={() => setExpandedId(expanded ? null : job.job_id)}
                >
                  <td className="chevron">{expanded ? '▼' : '▶'}</td>
                  <td className="mono">{job.job_id}</td>
                  <td>{job.dag_id}</td>
                  <td>{job.task_id}</td>
                  <td>
                    <span
                      className="badge"
                      style={{ backgroundColor: `${BADGE_COLORS[badge]}22`, color: BADGE_COLORS[badge] }}
                    >
                      {formatDuration(job.duration_sec)}
                    </span>
                  </td>
                  <td>{job.data_gb} GB</td>
                  <td>{job.avg_slots}</td>
                  <td>
                    <span className={`state state-${job.state.toLowerCase()}`}>{job.state}</span>
                  </td>
                </tr>
                {expanded && (
                  <tr key={`${job.job_id}-detail`} className="detail-row">
                    <td colSpan={8}>
                      <pre className="query-block">{job.query}</pre>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            onOptimize(job)
                          }}
                        >
                          Suggest optimizations
                        </button>
                        <button
                          type="button"
                          className="btn sm ghost"
                          onClick={(e) => {
                            e.stopPropagation()
                            onExplain(job)
                          }}
                        >
                          Explain slow run
                        </button>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
