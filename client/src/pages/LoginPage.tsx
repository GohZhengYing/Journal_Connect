import { Camera, Lock, Users } from 'lucide-react'
import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { api, errorField, errorMessage } from '../api'
import { useAuth } from '../auth/AuthContext'
import { Logo } from '../components/Logo'
import { Alert, Field, Spinner, Tabs } from '../components/ui'
import {
  checkConfirmation,
  checkEmail,
  checkName,
  checkPassword,
  checkUsername,
  failures,
} from '../lib/validation'
import './LoginPage.css'

type Mode = 'login' | 'signup'

interface LocationState {
  from?: string
  signup?: boolean
}

export function LoginPage() {
  const { status } = useAuth()
  const location = useLocation()
  const state = (location.state ?? {}) as LocationState
  const [mode, setMode] = useState<Mode>(state.signup ? 'signup' : 'login')

  if (status === 'signedIn') return <Navigate to={state.from ?? '/home'} replace />

  return (
    <div className="auth">
      <section className="auth-brand">
        <Logo size={44} />
        <div className="auth-brand-copy">
          <h1>Your days, shared with the people who matter.</h1>
          <p>Keep a photo journal of everyday moments and follow along with your friends' stories.</p>
        </div>
        <ul className="auth-features">
          <li>
            <Camera size={20} aria-hidden /> A photo and a few words for each day
          </li>
          <li>
            <Users size={20} aria-hidden /> A feed of entries from your friends
          </li>
          <li>
            <Lock size={20} aria-hidden /> Keep your journal public or friends-only
          </li>
        </ul>
      </section>

      <section className="auth-panel">
        <div className="auth-card card">
          <Tabs
            label="Log in or sign up"
            value={mode}
            onChange={setMode}
            items={[
              { key: 'login', label: 'Log in' },
              { key: 'signup', label: 'Sign up' },
            ]}
          />
          {mode === 'login' ? (
            <LoginForm from={state.from} onSwitch={() => setMode('signup')} />
          ) : (
            <SignupForm onSwitch={() => setMode('login')} />
          )}
        </div>
      </section>
    </div>
  )
}

function LoginForm({ from, onSwitch }: { from?: string; onSwitch: () => void }) {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!username.trim() || !password) {
      setError('Please enter your username and password')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const session = await api.login(username.trim(), password)
      signIn(session.token, session.user)
      navigate(from ?? '/home', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <form className="form-stack" onSubmit={submit} noValidate>
      <div>
        <h2>Welcome back</h2>
        <p className="muted">Log in to pick up where you left off.</p>
      </div>
      {error && <Alert tone="error">{error}</Alert>}
      <Field
        label="Username or email"
        autoComplete="username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        autoFocus
      />
      <Field
        label="Password"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
        {busy && <Spinner small label="Logging in" />} Log in
      </button>
      <p className="auth-switch muted">
        New to Journal Connect?{' '}
        <button type="button" className="link-button" onClick={onSwitch}>
          Create an account
        </button>
      </p>
    </form>
  )
}

type SignupField = 'name' | 'username' | 'email' | 'password' | 'confirm'

function SignupForm({ onSwitch }: { onSwitch: () => void }) {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState({ name: '', username: '', email: '', password: '', confirm: '' })
  const [isPrivate, setIsPrivate] = useState(false)
  const [errors, setErrors] = useState<Partial<Record<SignupField, string>>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  function bind(field: SignupField) {
    return {
      value: values[field],
      error: errors[field],
      onChange: (e: ChangeEvent<HTMLInputElement>) => {
        setValues((v) => ({ ...v, [field]: e.target.value }))
        setErrors((errs) => ({ ...errs, [field]: undefined }))
      },
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    const found = failures<SignupField>({
      name: checkName(values.name),
      username: checkUsername(values.username),
      email: checkEmail(values.email),
      password: checkPassword(values.password),
      confirm: checkConfirmation(values.password, values.confirm),
    })
    setErrors(found)
    setFormError(null)
    if (Object.keys(found).length > 0) return

    setBusy(true)
    try {
      const session = await api.signup({
        name: values.name.trim(),
        username: values.username.trim(),
        email: values.email.trim(),
        password: values.password,
        privacy: isPrivate,
      })
      signIn(session.token, session.user)
      navigate('/home', { replace: true })
    } catch (err) {
      const field = errorField(err) as SignupField | undefined
      if (field && field in values) setErrors({ [field]: errorMessage(err) })
      else setFormError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <form className="form-stack" onSubmit={submit} noValidate>
      <div>
        <h2>Start your journal</h2>
        <p className="muted">It takes less than a minute.</p>
      </div>
      {formError && <Alert tone="error">{formError}</Alert>}
      <div className="auth-row">
        <Field label="Name" autoComplete="name" {...bind('name')} autoFocus />
        <Field label="Username" autoComplete="username" {...bind('username')} />
      </div>
      <Field label="Email" type="email" autoComplete="email" {...bind('email')} />
      <div className="auth-row">
        <Field
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters"
          {...bind('password')}
        />
        <Field label="Confirm password" type="password" autoComplete="new-password" {...bind('confirm')} />
      </div>

      <fieldset className="privacy-choice">
        <legend className="field-label">Who can see your entries?</legend>
        <label className="privacy-option">
          <input type="radio" name="privacy" checked={!isPrivate} onChange={() => setIsPrivate(false)} />
          <span>
            <strong>Everyone</strong>
            <span className="muted">Shown in Discover for people who aren't your friends yet</span>
          </span>
        </label>
        <label className="privacy-option">
          <input type="radio" name="privacy" checked={isPrivate} onChange={() => setIsPrivate(true)} />
          <span>
            <strong>Friends only</strong>
            <span className="muted">Only people you accept can read your journal</span>
          </span>
        </label>
      </fieldset>

      <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
        {busy && <Spinner small label="Creating account" />} Create account
      </button>
      <p className="auth-switch muted">
        Already have an account?{' '}
        <button type="button" className="link-button" onClick={onSwitch}>
          Log in
        </button>
      </p>
    </form>
  )
}
