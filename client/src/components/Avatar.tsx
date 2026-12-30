import './Avatar.css'

/** A warm hue picked from the username, so each person keeps the same colour. */
function hueFor(seed: string): number {
  let hash = 0
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) | 0
  return Math.abs(hash) % 360
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? '?').slice(0, 2)
  return letters.toUpperCase()
}

export function Avatar({ name, seed, size = 40 }: { name: string; seed: string; size?: number }) {
  const hue = hueFor(seed)
  return (
    <span
      className="avatar"
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        ['--avatar-hue' as string]: hue,
      }}
    >
      {initials(name)}
    </span>
  )
}
