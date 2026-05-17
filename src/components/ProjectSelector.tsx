import { useState } from 'react'
import { validateConnection } from '../api/bigquery'
import type { AuthMethod, ProjectConfig } from '../types/bq'
import { REGIONS } from '../types/bq'

interface ProjectSelectorProps {
  config: ProjectConfig
  onChange: (config: ProjectConfig) => void
  onValidated: () => void
}

export function ProjectSelector({ config, onChange, onValidated }: ProjectSelectorProps) {
  const [validating, setValidating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const update = (patch: Partial<ProjectConfig>) => {
    onChange({ ...config, ...patch })
    setError(null)
  }

  const handleValidate = async () => {
    setValidating(true)
    setError(null)
    const ok = await validateConnection(config)
    setValidating(false)
    if (ok) {
      onValidated()
    } else {
      setError('Enter a valid project ID and auth credentials.')
    }
  }

  return (
    <section className="card">
      <header className="card-header">
        <span className="step-badge">1</span>
        <div>
          <h2>GCP Project</h2>
          <p>Connect to your BigQuery project via OAuth, service account, or ADC.</p>
        </div>
      </header>

      <div className="form-grid">
        <label>
          Auth method
          <select
            value={config.authMethod}
            onChange={(e) => update({ authMethod: e.target.value as AuthMethod })}
          >
            <option value="oauth">Google OAuth 2.0</option>
            <option value="service_account">Service Account</option>
            <option value="adc">Application Default Credentials</option>
          </select>
        </label>

        <label>
          Region
          <select
            value={config.region}
            onChange={(e) => update({ region: e.target.value })}
          >
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>

        <label className="span-2">
          Project ID
          <input
            type="text"
            placeholder="my-gcp-project"
            value={config.projectId}
            onChange={(e) => update({ projectId: e.target.value })}
          />
        </label>

        {(config.authMethod === 'oauth' || config.authMethod === 'service_account') && (
          <label className="span-2">
            Access token
            <input
              type="password"
              placeholder={
                config.authMethod === 'oauth'
                  ? 'Paste OAuth access token (or connect via GCP console)'
                  : 'Bearer token from service account'
              }
              value={config.accessToken ?? ''}
              onChange={(e) => update({ accessToken: e.target.value })}
            />
            <span className="hint">
              Live BQ queries use this token. Without it, mock Airflow job data is shown.
            </span>
          </label>
        )}
      </div>

      {error && <p className="error-text">{error}</p>}

      <footer className="card-footer">
        <button
          type="button"
          className="btn primary"
          disabled={validating || !config.projectId.trim()}
          onClick={handleValidate}
        >
          {validating ? 'Validating…' : 'Validate & continue'}
        </button>
      </footer>
    </section>
  )
}
