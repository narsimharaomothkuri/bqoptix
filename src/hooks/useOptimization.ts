import { useCallback, useState } from 'react'
import { requestOptimization } from '../api/claude'
import type { BQJob, OptimizationResult } from '../types/bq'

type OptimizationMode = 'optimize' | 'explain'

interface UseOptimizationResult {
  loading: boolean
  error: string | null
  result: OptimizationResult | string | null
  mode: OptimizationMode | null
  run: (job: BQJob, mode: OptimizationMode) => Promise<void>
  reset: () => void
}

export function useOptimization(): UseOptimizationResult {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<OptimizationResult | string | null>(null)
  const [mode, setMode] = useState<OptimizationMode | null>(null)

  const run = useCallback(async (job: BQJob, optimizationMode: OptimizationMode) => {
    setLoading(true)
    setError(null)
    setMode(optimizationMode)
    setResult(null)
    try {
      const data = await requestOptimization(job, optimizationMode)
      setResult(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Optimization request failed')
    } finally {
      setLoading(false)
    }
  }, [])

  const reset = useCallback(() => {
    setResult(null)
    setError(null)
    setMode(null)
  }, [])

  return { loading, error, result, mode, run, reset }
}
