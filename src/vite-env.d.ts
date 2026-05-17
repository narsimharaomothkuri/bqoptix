/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GCP_CLIENT_ID?: string
  readonly VITE_BQ_API_BASE?: string
  readonly VITE_CLAUDE_API_KEY?: string
  readonly VITE_DEFAULT_REGION?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
