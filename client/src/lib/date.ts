/** Parses YYYY-MM-DD as a calendar day, independent of the viewer's time zone. */
function parseDay(day: string): Date | null {
  const [year, month, date] = day.split('-').map(Number)
  if (!year || !month || !date) return null
  return new Date(Date.UTC(year, month - 1, date))
}

const longFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

/** e.g. "Tuesday, 30 December 2026" in the viewer's locale. */
export function formatDay(day: string): string {
  const parsed = parseDay(day)
  return parsed ? longFormat.format(parsed) : day
}

/** Today in the viewer's time zone, as YYYY-MM-DD. */
export function today(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function greeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}
