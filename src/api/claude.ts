import type { BQJob, OptimizationResult } from '../types/bq'

const CLAUDE_API_KEY = import.meta.env.VITE_CLAUDE_API_KEY as string | undefined
const MODEL = 'claude-sonnet-4-20250514'

function buildPrompt(job: BQJob, mode: 'optimize' | 'explain'): string {
  if (mode === 'explain') {
    return `Explain why this BigQuery job may have run slowly. Consider scan volume, slot usage, and SQL patterns.

Job: ${job.job_id}
DAG: ${job.dag_id} / ${job.task_id}
Duration: ${job.duration_sec}s | Data: ${job.data_gb} GB | Avg slots: ${job.avg_slots}

Query:
${job.query}

Be concise. Use bullet points.`
  }

  return `Analyse this BigQuery SQL and suggest how to reduce slot usage.
Return sections: partition fix, clustering keys, SELECT * issues, approximate functions, materialization.

Job: ${job.job_id}
DAG: ${job.dag_id} / ${job.task_id}
Duration: ${job.duration_sec}s | Data: ${job.data_gb} GB | Avg slots: ${job.avg_slots}

Query:
${job.query}`
}

function parseOptimizationText(text: string): OptimizationResult {
  const sections: OptimizationResult = {
    partition: '',
    clustering: '',
    selectStar: '',
    approximate: '',
    materialization: '',
    raw: text,
  }

  const patterns: Array<[keyof OptimizationResult, RegExp]> = [
    ['partition', /partition[^:\n]*:?\s*([\s\S]*?)(?=cluster|select|approx|material|$)/i],
    ['clustering', /cluster[^:\n]*:?\s*([\s\S]*?)(?=select|approx|material|partition|$)/i],
    ['selectStar', /select\s*\*[^:\n]*:?\s*([\s\S]*?)(?=approx|material|partition|cluster|$)/i],
    ['approximate', /approx[^:\n]*:?\s*([\s\S]*?)(?=material|partition|cluster|select|$)/i],
    ['materialization', /material[^:\n]*:?\s*([\s\S]*?)$/i],
  ]

  for (const [key, regex] of patterns) {
    const match = text.match(regex)
    if (match?.[1]?.trim()) {
      sections[key] = match[1].trim().slice(0, 500)
    }
  }

  if (!sections.partition && !sections.clustering) {
    sections.partition = text.slice(0, 400)
  }

  return sections
}

function mockOptimization(job: BQJob, mode: 'optimize' | 'explain'): OptimizationResult | string {
  if (mode === 'explain') {
    return `This job scanned ${job.data_gb} GB over ${job.duration_sec}s (~${job.avg_slots} avg slots).

Likely causes:
• Full table scan on \`events\` without partition filter
• Aggregation over high-cardinality \`customer_id\`
• No clustering on common filter columns

Consider filtering on \`event_ts\` and pre-aggregating by day before the final GROUP BY.`
  }

  return {
    partition: 'Add PARTITION BY DATE(event_ts) and filter: WHERE event_ts >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 7 DAY)',
    clustering: 'CLUSTER BY customer_id on the events table if filtering/joining on that column frequently',
    selectStar: 'Replace SELECT * with explicit columns — you only need event_ts, customer_id, revenue',
    approximate: 'If distinct counts are acceptable, swap COUNT(DISTINCT x) with APPROX_COUNT_DISTINCT(x)',
    materialization: 'Materialize daily aggregates to a staging table; downstream DAG tasks read the smaller table',
  }
}

export async function requestOptimization(
  job: BQJob,
  mode: 'optimize' | 'explain' = 'optimize'
): Promise<OptimizationResult | string> {
  if (!CLAUDE_API_KEY) {
    const mock = mockOptimization(job, mode)
    await new Promise((r) => setTimeout(r, 600))
    return mock
  }

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': CLAUDE_API_KEY,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1000,
      messages: [
        {
          role: 'user',
          content: buildPrompt(job, mode),
        },
      ],
    }),
  })

  if (!response.ok) {
    const err = await response.text()
    throw new Error(`Claude API error: ${response.status} ${err}`)
  }

  const data = await response.json()
  const text =
    data.content?.find((b: { type: string }) => b.type === 'text')?.text ?? ''

  if (mode === 'explain') return text
  return parseOptimizationText(text)
}
