import { useId } from 'react'
import './Logo.css'

/** The Journal Connect mark: an open journal with a bookmark ribbon. Same drawing as public/favicon.svg. */
export function LogoMark({ size = 36 }: { size?: number }) {
  const gradient = useId()
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={gradient} x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F4A04E" />
          <stop offset="1" stopColor="#C9521C" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gradient})`} />
      <path d="M30.6 19.6C25.4 16.4 18.6 15.6 11.5 17.2V45.6C18.6 44 25.4 44.8 30.6 48Z" fill="#FFF8EF" />
      <path
        d="M33.4 19.6C38.6 16.4 45.4 15.6 52.5 17.2V45.6C45.4 44 38.6 44.8 33.4 48Z"
        fill="#FFF8EF"
        fillOpacity=".86"
      />
      <path
        d="M15.5 25.2C19.2 24.6 23.2 25 26.6 26.6M15.5 31.2C19.2 30.6 23.2 31 26.6 32.6"
        stroke="#E07A36"
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M40.5 15.9V30.5L44 27.4L47.5 30.5V15.5C45.2 15.4 42.8 15.5 40.5 15.9Z" fill="#8F310D" />
    </svg>
  )
}

export function Logo({ size = 36, compact = false }: { size?: number; compact?: boolean }) {
  return (
    <span className="logo">
      <LogoMark size={size} />
      <span className={compact ? 'logo-word logo-word--compact' : 'logo-word'}>
        Journal <em>Connect</em>
      </span>
    </span>
  )
}
