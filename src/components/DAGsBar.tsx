import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { DAGSummary } from '../types/bq'
import { formatDuration } from '../utils/format'

interface DAGsBarProps {
  summaries: DAGSummary[]
}

export function DAGsBar({ summaries }: DAGsBarProps) {
  const data = summaries.map((s) => ({
    name: `${s.dag_id}\n${s.task_id}`,
    duration: s.total_duration_sec,
    slotSec: Math.round(s.total_slot_sec),
    runs: s.job_runs,
  }))

  if (data.length === 0) {
    return <p className="empty-state">No DAG summaries available.</p>
  }

  return (
    <div className="chart-container">
      <ResponsiveContainer width="100%" height={360}>
        <BarChart data={data} layout="vertical" margin={{ left: 120, right: 24 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2a3344" />
          <XAxis type="number" tickFormatter={(v) => formatDuration(v)} stroke="#8b95a8" />
          <YAxis type="category" dataKey="name" width={110} stroke="#8b95a8" tick={{ fontSize: 11 }} />
          <Tooltip
            contentStyle={{ background: '#1a2233', border: '1px solid #2a3344' }}
            formatter={(value: number, name: string) => {
              if (name === 'duration') return [formatDuration(value), 'Total duration']
              return [value, name]
            }}
          />
          <Bar dataKey="duration" fill="#4f8cff" radius={[0, 4, 4, 0]} name="duration" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

