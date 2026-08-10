export function formatDate(timestamp: string): string {
  return new Date(timestamp).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

// "2 days and 4 hours", "1 hour", "less than a minute" — for a countdown to
// a future timestamp. Assumes targetTimestamp is in the future; days/hours
// are floored (a "day" only counts once it's fully elapsed).
export function formatTimeUntil(targetTimestamp: string): string {
  const totalMinutes = Math.max(
    0,
    Math.floor((new Date(targetTimestamp).getTime() - Date.now()) / 60000),
  )
  const days = Math.floor(totalMinutes / (60 * 24))
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60)
  const minutes = totalMinutes % 60

  const parts: string[] = []
  if (days > 0) parts.push(`${days} day${days === 1 ? '' : 's'}`)
  if (hours > 0) parts.push(`${hours} hour${hours === 1 ? '' : 's'}`)
  if (parts.length > 0) return parts.join(' and ')

  if (minutes > 0) return `${minutes} minute${minutes === 1 ? '' : 's'}`
  return 'less than a minute'
}

// decimals defaults to 0 — every percent change display in the app is a
// whole-number percent; pass a higher value only for somewhere that
// specifically needs finer precision.
export function formatPercentChange(percentChange: number | null, decimals = 0): string {
  if (percentChange === null) return '—'
  const sign = percentChange > 0 ? '+' : ''
  const magnitude = Math.abs(percentChange)
  const formatted =
    magnitude > 1000
      ? percentChange.toLocaleString(undefined, {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })
      : percentChange.toFixed(decimals)
  return `${sign}${formatted}%`
}

export function changeClass(percentChange: number | null): string {
  if (percentChange === null || percentChange === 0) return 'change-neutral'
  return percentChange > 0 ? 'change-positive' : 'change-negative'
}

export function formatRate(rate: number): string {
  if (rate >= 1000) return `${(rate / 1000).toFixed(rate >= 10000 ? 0 : 1)}k`
  if (rate >= 100) return rate.toFixed(0)
  if (rate >= 10) return rate.toFixed(1)
  return rate.toFixed(2)
}

// Categories come from the backend as title-cased, space-separated words
// derived straight from a data file's own name (e.g. "lineage-gems.json" ->
// "Lineage Gems") — only the last word ever carries the plural, so only it
// needs singularizing. Skipped when that word ends in a double "s" (e.g.
// "Abyss") since that's a name, not a real plural, and stripping one s would
// mangle it; "Currency" is already singular and has no trailing s to strip.
export function singularizeCategory(category: string): string {
  const words = category.split(' ')
  const last = words[words.length - 1]
  if (last.endsWith('s') && !last.endsWith('ss')) {
    words[words.length - 1] = last.slice(0, -1)
  }
  return words.join(' ')
}
