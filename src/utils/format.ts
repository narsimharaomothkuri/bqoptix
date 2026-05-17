export function formatDuration(seconds: number): string {
  if (seconds >= 3600) {
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    return `${h}h ${m}m`
  }
  if (seconds >= 60) {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}m ${s}s`
  }
  return `${seconds}s`
}

export type DurationBadge = 'slow' | 'warn' | 'ok'

export function getDurationBadge(seconds: number): DurationBadge {
  if (seconds > 600) return 'slow'
  if (seconds >= 300) return 'warn'
  return 'ok'
}

export const BADGE_COLORS: Record<DurationBadge, string> = {
  slow: '#E24B4A',
  warn: '#EF9F27',
  ok: '#1D9E75',
}
