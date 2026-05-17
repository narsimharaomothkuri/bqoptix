import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { BQJob } from '../types/bq'
import { formatDuration } from '../utils/format'

interface DurationChartProps {
  jobs: BQJob[]
}

export function DurationChart({ jobs }: DurationChartProps) {
  const top10 = [...jobs]
    .sort((a, b) => b.duration_sec - a.duration_sec)
    .slice(0, 10)
    .map((j) => ({
      name: j.task_id.slice(0, 12),
      duration: j.duration_sec,
      dataGb: j.data_gb,
      fullLabel: `${j.dag_id}/${j.task_id}`,
    }))

  if (top10.length === 0) {
    return <p className="empty-state">No jobs to chart.</p>
  }

  return (
    <div className="chart-container">
      <ResponsiveContainer width="100%" height={380}>
        <ComposedChart data={top10} margin={{ top: 8, right: 48, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2a3344" />
          <XAxis dataKey="name" stroke="#8b95a8" tick={{ fontSize: 11 }} />
          <YAxis
            yAxisId="left"
            stroke="#4f8cff"
            tickFormatter={(v) => formatDuration(v)}
          />
          <YAxis yAxisId="right" orientation="right" stroke="#1D9E75" unit=" GB" />
          <Tooltip
            contentStyle={{ background: '#1a2233', border: '1px solid #2a3344' }}
            labelFormatter={(_, payload) =>
              payload?.[0]?.payload?.fullLabel ?? ''
            }
          />
          <Legend />
          <Bar
            yAxisId="left"
            dataKey="duration"
            name="Duration"
            fill="#4f8cff"
            radius={[4, 4, 0, 0]}
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="dataGb"
            name="Data scanned (GB)"
            stroke="#1D9E75"
            strokeWidth={2}
            dot={{ r: 4 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
