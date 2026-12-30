import { Check, Clock, UserCheck, UserPlus, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { api, errorMessage, type Relation } from '../api'
import { useAuth } from '../auth/AuthContext'
import { ConfirmDialog } from './Modal'
import { Spinner } from './ui'
import './RelationActions.css'

/** The buttons for befriending someone, matched to where things stand with them. */
export function RelationActions({
  userId,
  name,
  relation,
  onChange,
}: {
  userId: string
  name: string
  relation: Relation
  onChange: (relation: Relation) => void
}) {
  const { isDemo, refresh } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmUnfriend, setConfirmUnfriend] = useState(false)

  async function run(action: (id: string) => Promise<Relation>) {
    setBusy(true)
    setError(null)
    try {
      onChange(await action(userId))
      void refresh()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const disabled = busy || isDemo
  const title = isDemo ? 'The demo account cannot change friends' : undefined

  let buttons: ReactNode = null
  switch (relation) {
    case 'none':
      buttons = (
        <button className="btn btn-primary btn-sm" disabled={disabled} title={title} onClick={() => run(api.sendRequest)}>
          {busy ? <Spinner small /> : <UserPlus size={16} />} Add friend
        </button>
      )
      break
    case 'sent':
      buttons = (
        <button
          className="btn btn-secondary btn-sm"
          disabled={disabled}
          title={title ?? 'Withdraw your request'}
          onClick={() => run(api.cancelRequest)}
        >
          {busy ? <Spinner small /> : <Clock size={16} />} Requested · Cancel
        </button>
      )
      break
    case 'pending':
      buttons = (
        <>
          <button className="btn btn-primary btn-sm" disabled={disabled} title={title} onClick={() => run(api.acceptRequest)}>
            {busy ? <Spinner small /> : <Check size={16} />} Accept
          </button>
          <button className="btn btn-secondary btn-sm" disabled={disabled} title={title} onClick={() => run(api.declineRequest)}>
            <X size={16} /> Decline
          </button>
        </>
      )
      break
    case 'friend':
      buttons = (
        <button
          className="btn btn-secondary btn-sm"
          disabled={disabled}
          title={title ?? `Remove ${name} from your friends`}
          onClick={() => setConfirmUnfriend(true)}
        >
          <UserCheck size={16} /> Friends
        </button>
      )
      break
    case 'self':
      return null
  }

  return (
    <div className="relation-actions">
      <div className="relation-buttons">{buttons}</div>
      {error && <span className="field-error">{error}</span>}
      {confirmUnfriend && (
        <ConfirmDialog
          title={`Remove ${name}?`}
          message={`You will stop seeing each other's entries in your feeds. You can send a new request later.`}
          confirmLabel="Remove friend"
          onClose={() => setConfirmUnfriend(false)}
          onConfirm={async () => {
            onChange(await api.unfriend(userId))
            void refresh()
          }}
        />
      )}
    </div>
  )
}
