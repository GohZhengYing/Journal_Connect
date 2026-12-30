import { AlertCircle, CheckCircle2, Eye, EyeOff, Info } from 'lucide-react'
import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import './ui.css'

export function Spinner({ small = false, label = 'Loading' }: { small?: boolean; label?: string }) {
  return <span className={small ? 'spinner spinner-sm' : 'spinner'} role="status" aria-label={label} />
}

export function PageSpinner() {
  return (
    <div className="spinner-center">
      <Spinner />
    </div>
  )
}

type Tone = 'error' | 'success' | 'info'
const toneIcon = { error: AlertCircle, success: CheckCircle2, info: Info }

export function Alert({ tone, children }: { tone: Tone; children: ReactNode }) {
  const Icon = toneIcon[tone]
  return (
    <div className={`alert alert-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon size={18} aria-hidden />
      <div>{children}</div>
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon: ReactNode
  title: string
  children?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon" aria-hidden>
        {icon}
      </div>
      <h3>{title}</h3>
      {children && <p className="muted">{children}</p>}
      {action}
    </div>
  )
}

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  hint?: string
}

/** A labelled text input with its error message wired up for screen readers. */
export function Field({ label, error, hint, type, ...input }: FieldProps) {
  const id = useId()
  const [revealed, setRevealed] = useState(false)
  const isPassword = type === 'password'
  const described = error ? `${id}-error` : hint ? `${id}-hint` : undefined

  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <div className={isPassword ? 'password-input' : undefined}>
        <input
          id={id}
          className="input"
          type={isPassword && revealed ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={described}
          {...input}
        />
        {isPassword && (
          <button
            type="button"
            className="icon-btn password-toggle"
            onClick={() => setRevealed((v) => !v)}
            aria-label={revealed ? 'Hide password' : 'Show password'}
          >
            {revealed ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {error ? (
        <span id={`${id}-error`} className="field-error">
          {error}
        </span>
      ) : (
        hint && (
          <span id={`${id}-hint`} className="field-hint">
            {hint}
          </span>
        )
      )}
    </div>
  )
}

export interface TabItem<K extends string> {
  key: K
  label: string
  count?: number
}

/** A segmented control. Panels are rendered by the caller. */
export function Tabs<K extends string>({
  items,
  value,
  onChange,
  label,
}: {
  items: TabItem<K>[]
  value: K
  onChange: (key: K) => void
  label: string
}) {
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          role="tab"
          aria-selected={item.key === value}
          className="tab"
          onClick={() => onChange(item.key)}
        >
          {item.label}
          {item.count ? <span className="badge">{item.count}</span> : null}
        </button>
      ))}
    </div>
  )
}
