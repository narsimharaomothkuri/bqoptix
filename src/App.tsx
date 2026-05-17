import { useState } from 'react'
import { DAGSelector } from './components/DAGSelector'
import { FiltersPanel } from './components/FiltersPanel'
import { JobsDashboard } from './components/JobsDashboard'
import { OptimizationPanel } from './components/OptimizationPanel'
import { ProjectSelector } from './components/ProjectSelector'
import { useBQJobs } from './hooks/useBQJobs'
import { useOptimization } from './hooks/useOptimization'
import type { BQJob, FilterConfig, ProjectConfig } from './types/bq'

type Step = 1 | 2 | 3 | 4

const DEFAULT_PROJECT: ProjectConfig = {
  authMethod: 'oauth',
  projectId: '',
  region: import.meta.env.VITE_DEFAULT_REGION ?? 'region-us',
}

const DEFAULT_FILTERS: FilterConfig = {
  lookback: '7d',
  jobState: 'DONE',
  minSlotThreshold: 0,
  dagIds: [],
  taskId: '',
}

export default function App() {
  const [step, setStep] = useState<Step>(1)
  const [project, setProject] = useState<ProjectConfig>(DEFAULT_PROJECT)
  const [filters, setFilters] = useState<FilterConfig>(DEFAULT_FILTERS)
  const [selectedJob, setSelectedJob] = useState<BQJob | null>(null)

  const { jobs, dagSummaries, loading, error, loadJobs } = useBQJobs()
  const optimization = useOptimization()

  const handleAnalyze = async () => {
    setStep(4)
    await loadJobs(project, filters)
  }

  const openOptimization = (job: BQJob, mode: 'optimize' | 'explain') => {
    setSelectedJob(job)
    optimization.reset()
    void optimization.run(job, mode)
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="brand">
          <span className="logo">BQ</span>
          <div>
            <h1>BQOptix</h1>
            <p>Analyse BigQuery jobs, find slot hogs, fix them fast</p>
          </div>
        </div>
        <nav className="stepper" aria-label="Progress">
          {[1, 2, 3, 4].map((s) => (
            <span key={s} className={`step-dot ${step >= s ? 'done' : ''} ${step === s ? 'current' : ''}`}>
              {s}
            </span>
          ))}
        </nav>
      </header>

      <main className={`main ${step === 4 ? 'wide' : ''}`}>
        {step === 1 && (
          <ProjectSelector
            config={project}
            onChange={setProject}
            onValidated={() => setStep(2)}
          />
        )}

        {step === 2 && (
          <DAGSelector
            project={project}
            filters={filters}
            onChange={setFilters}
            onBack={() => setStep(1)}
            onContinue={() => setStep(3)}
          />
        )}

        {step === 3 && (
          <FiltersPanel
            filters={filters}
            onChange={setFilters}
            onBack={() => setStep(2)}
            onAnalyze={handleAnalyze}
            loading={loading}
          />
        )}

        {step === 4 && (
          <JobsDashboard
            jobs={jobs}
            dagSummaries={dagSummaries}
            projectId={project.projectId}
            loading={loading}
            error={error}
            onOptimize={(job) => openOptimization(job, 'optimize')}
            onExplain={(job) => openOptimization(job, 'explain')}
            onBack={() => setStep(1)}
          />
        )}
      </main>

      {selectedJob && (
        <OptimizationPanel
          job={selectedJob}
          loading={optimization.loading}
          error={optimization.error}
          result={optimization.result}
          mode={optimization.mode}
          onClose={() => {
            setSelectedJob(null)
            optimization.reset()
          }}
        />
      )}

      <footer className="app-footer">
        <span>Powered by INFORMATION_SCHEMA.JOBS_BY_PROJECT · Airflow labels</span>
        <span className="tagline">Find the slow, fix the waste.</span>
      </footer>
    </div>
  )
}
