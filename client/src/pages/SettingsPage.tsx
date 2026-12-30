import { useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, errorField, errorMessage, type Me } from '../api'
import { useAuth, useMe } from '../auth/AuthContext'
import { Modal } from '../components/Modal'
import { Alert, Field, Spinner } from '../components/ui'
import { checkConfirmation, checkEmail, checkName, checkPassword, checkUsername, failures } from '../lib/validation'
import './SettingsPage.css'

/** Tracks one settings form: its field errors, overall message and progress. */
function useSection<F extends string>() {
  const { setUser } = useAuth()
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Partial<Record<F, string>>>({})
  const [message, setMessage] = useState<{ tone: 'error' | 'success'; text: string } | null>(null)

  async function run(checks: Partial<Record<F, string>>, action: () => Promise<Me>, success: string) {
    setErrors(checks)
    setMessage(null)
    if (Object.keys(checks).length > 0) return false
    setBusy(true)
    try {
      setUser(await action())
      setMessage({ tone: 'success', text: success })
      return true
    } catch (err) {
      const field = errorField(err) as F | undefined
      if (field) setErrors({ [field]: errorMessage(err) } as Partial<Record<F, string>>)
      else setMessage({ tone: 'error', text: errorMessage(err) })
      return false
    } finally {
      setBusy(false)
    }
  }

  function clear(field: F) {
    setErrors((e) => ({ ...e, [field]: undefined }))
    setMessage(null)
  }

  return { busy, errors, message, run, clear }
}

function Section({
  title,
  description,
  children,
  danger = false,
}: {
  title: string
  description: string
  children: ReactNode
  danger?: boolean
}) {
  return (
    <section className={danger ? 'settings-section card danger-zone' : 'settings-section card'}>
      <div className="settings-section-intro">
        <h2>{title}</h2>
        <p className="muted">{description}</p>
      </div>
      <div className="settings-section-body">{children}</div>
    </section>
  )
}

export function SettingsPage() {
  const { isDemo } = useAuth()
  return (
    <div className="settings">
      <header className="page-header">
        <div>
          <h1>Settings</h1>
          <p className="muted">Manage your profile, sign-in details and privacy.</p>
        </div>
      </header>
      {isDemo && (
        <div className="settings-demo">
          <Alert tone="info">The demo account's settings cannot be changed.</Alert>
        </div>
      )}
      <fieldset className="settings-list" disabled={isDemo}>
        <ProfileSection />
        <PrivacySection />
        <EmailSection />
        <PasswordSection />
        <DeleteSection />
      </fieldset>
    </div>
  )
}

function SectionMessage({ message }: { message: { tone: 'error' | 'success'; text: string } | null }) {
  return message ? <Alert tone={message.tone}>{message.text}</Alert> : null
}

function SaveButton({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <div className="settings-actions">
      <button type="submit" className="btn btn-primary" disabled={busy}>
        {busy && <Spinner small label="Saving" />} {children}
      </button>
    </div>
  )
}

function ProfileSection() {
  const me = useMe()
  const [name, setName] = useState(me.name)
  const [username, setUsername] = useState(me.username)
  const section = useSection<'name' | 'username'>()
  const unchanged = name.trim() === me.name && username.trim() === me.username

  function submit(event: FormEvent) {
    event.preventDefault()
    void section.run(
      failures({ name: checkName(name), username: checkUsername(username) }),
      () => api.updateProfile({ name: name.trim(), username: username.trim() }),
      'Profile updated',
    )
  }

  return (
    <Section title="Profile" description="How friends find and recognise you.">
      <form className="form-stack" onSubmit={submit} noValidate>
        <Field
          label="Name"
          value={name}
          error={section.errors.name}
          onChange={(e) => {
            setName(e.target.value)
            section.clear('name')
          }}
        />
        <Field
          label="Username"
          value={username}
          error={section.errors.username}
          hint="Letters, numbers and underscores"
          onChange={(e) => {
            setUsername(e.target.value)
            section.clear('username')
          }}
        />
        <SectionMessage message={section.message} />
        <div className="settings-actions">
          <button type="submit" className="btn btn-primary" disabled={section.busy || unchanged}>
            {section.busy && <Spinner small label="Saving" />} Save profile
          </button>
        </div>
      </form>
    </Section>
  )
}

function PrivacySection() {
  const me = useMe()
  const section = useSection<never>()
  // Shows the choice at once; falls back to the saved value if saving fails.
  const [selected, setSelected] = useState(me.privacy)

  async function choose(isPrivate: boolean) {
    if (isPrivate === selected) return
    setSelected(isPrivate)
    const saved = await section.run(
      {},
      () => api.updatePrivacy(isPrivate),
      isPrivate ? 'Your journal is now friends-only' : 'Your journal is now public',
    )
    if (!saved) setSelected(!isPrivate)
  }

  return (
    <Section title="Privacy" description="Choose who can read your journal entries.">
      <div className="form-stack">
        <div className="privacy-choice" role="radiogroup" aria-label="Who can see your entries">
          <label className="privacy-option">
            <input type="radio" name="privacy" checked={!selected} onChange={() => void choose(false)} disabled={section.busy} />
            <span>
              <strong>Everyone</strong>
              <span className="muted">Anyone on Journal Connect can read your entries and find them in Discover.</span>
            </span>
          </label>
          <label className="privacy-option">
            <input type="radio" name="privacy" checked={selected} onChange={() => void choose(true)} disabled={section.busy} />
            <span>
              <strong>Friends only</strong>
              <span className="muted">Only people you've accepted as friends can read your entries.</span>
            </span>
          </label>
        </div>
        <SectionMessage message={section.message} />
      </div>
    </Section>
  )
}

function EmailSection() {
  const me = useMe()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const section = useSection<'email' | 'password'>()

  async function submit(event: FormEvent) {
    event.preventDefault()
    const done = await section.run(
      failures({ email: checkEmail(email), password: password ? null : 'Please enter your password' }),
      () => api.updateEmail(email.trim(), password),
      'Email updated',
    )
    if (done) {
      setEmail('')
      setPassword('')
    }
  }

  return (
    <Section title="Email" description={`Currently ${me.email}`}>
      <form className="form-stack" onSubmit={submit} noValidate>
        <Field
          label="New email"
          type="email"
          autoComplete="email"
          value={email}
          error={section.errors.email}
          onChange={(e) => {
            setEmail(e.target.value)
            section.clear('email')
          }}
        />
        <Field
          label="Current password"
          type="password"
          autoComplete="current-password"
          value={password}
          error={section.errors.password}
          onChange={(e) => {
            setPassword(e.target.value)
            section.clear('password')
          }}
        />
        <SectionMessage message={section.message} />
        <SaveButton busy={section.busy}>Change email</SaveButton>
      </form>
    </Section>
  )
}

function PasswordSection() {
  const [values, setValues] = useState({ password: '', newPassword: '', confirm: '' })
  const section = useSection<'password' | 'newPassword' | 'confirm'>()

  function bind(field: keyof typeof values) {
    return {
      value: values[field],
      error: section.errors[field],
      onChange: (e: ChangeEvent<HTMLInputElement>) => {
        setValues((v) => ({ ...v, [field]: e.target.value }))
        section.clear(field)
      },
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    const done = await section.run(
      failures({
        password: values.password ? null : 'Please enter your current password',
        newPassword:
          checkPassword(values.newPassword) ??
          (values.newPassword === values.password ? 'Choose a password you are not using now' : null),
        confirm: checkConfirmation(values.newPassword, values.confirm),
      }),
      () => api.updatePassword(values.password, values.newPassword),
      'Password changed',
    )
    if (done) setValues({ password: '', newPassword: '', confirm: '' })
  }

  return (
    <Section title="Password" description="Use at least 8 characters.">
      <form className="form-stack" onSubmit={submit} noValidate>
        <Field label="Current password" type="password" autoComplete="current-password" {...bind('password')} />
        <Field label="New password" type="password" autoComplete="new-password" {...bind('newPassword')} />
        <Field label="Confirm new password" type="password" autoComplete="new-password" {...bind('confirm')} />
        <SectionMessage message={section.message} />
        <SaveButton busy={section.busy}>Change password</SaveButton>
      </form>
    </Section>
  )
}

function DeleteSection() {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!password) {
      setError('Please enter your password')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await api.deleteAccount(password)
      signOut()
      navigate('/login', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <Section
      danger
      title="Delete account"
      description="Permanently remove your account, all of your entries and your friendships."
    >
      <div>
        <button type="button" className="btn btn-danger" onClick={() => setOpen(true)}>
          Delete my account
        </button>
      </div>
      {open && (
        <Modal title="Delete your account?" onClose={() => setOpen(false)}>
          <form className="form-stack" onSubmit={submit} noValidate>
            <p className="muted">
              This deletes your journal and removes you from your friends' lists. It cannot be undone.
            </p>
            <Field
              label="Enter your password to confirm"
              type="password"
              autoComplete="current-password"
              value={password}
              error={error ?? undefined}
              onChange={(e) => {
                setPassword(e.target.value)
                setError(null)
              }}
              autoFocus
            />
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-danger" disabled={busy}>
                {busy && <Spinner small label="Deleting" />} Delete forever
              </button>
            </div>
          </form>
        </Modal>
      )}
    </Section>
  )
}
