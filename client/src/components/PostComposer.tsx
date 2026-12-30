import { ImagePlus, RefreshCw, X } from 'lucide-react'
import { useId, useRef, useState, type FormEvent } from 'react'
import { api, errorMessage, type Post } from '../api'
import { useAuth } from '../auth/AuthContext'
import { today } from '../lib/date'
import { resizeImage } from '../lib/image'
import { MAX_DESCRIPTION_LENGTH, checkDescription } from '../lib/validation'
import { Alert, Spinner } from './ui'
import './PostComposer.css'

/** Writes a new journal entry, or edits `initial` when given. */
export function PostComposer({
  initial,
  onSaved,
  onCancel,
}: {
  initial?: Post
  onSaved: (post: Post) => void
  onCancel?: () => void
}) {
  const { isDemo } = useAuth()
  const [image, setImage] = useState(initial?.image ?? '')
  const [date, setDate] = useState(initial?.date ?? today())
  const [description, setDescription] = useState(initial?.description ?? '')
  const [processing, setProcessing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const ids = useId()
  const editing = Boolean(initial)

  async function choosePhoto(file: File | undefined) {
    if (!file) return
    setError(null)
    setProcessing(true)
    try {
      setImage(await resizeImage(file))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That image could not be used')
    } finally {
      setProcessing(false)
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    const problem = checkDescription(description) ?? (date ? null : 'Please pick a date')
    if (problem) {
      setError(problem)
      return
    }
    setSaving(true)
    setError(null)
    try {
      const input = { image, date, description: description.trim() }
      const saved = initial ? await api.updatePost(initial._id, input) : await api.createPost(input)
      if (!initial) {
        setImage('')
        setDescription('')
        setDate(today())
      }
      onSaved(saved)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="composer" onSubmit={submit} noValidate>
      <div className="composer-photo">
        {image ? (
          <div className="composer-preview">
            <img src={image} alt="Selected photo" />
            <div className="composer-preview-actions">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => fileInput.current?.click()}>
                <RefreshCw size={14} /> Change
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setImage('')}>
                <X size={14} /> Remove
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="composer-dropzone"
            onClick={() => fileInput.current?.click()}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              void choosePhoto(event.dataTransfer.files[0])
            }}
            disabled={processing}
          >
            {processing ? <Spinner /> : <ImagePlus size={28} aria-hidden />}
            <span className="composer-dropzone-title">{processing ? 'Preparing photo…' : 'Add a photo'}</span>
            <span className="composer-dropzone-hint">Optional · click or drop an image</span>
          </button>
        )}
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => void choosePhoto(event.target.files?.[0])}
        />
      </div>

      <div className="composer-fields">
        <div className="field">
          <label className="field-label" htmlFor={`${ids}-date`}>
            Date
          </label>
          <input
            id={`${ids}-date`}
            className="input composer-date"
            type="date"
            value={date}
            max={today()}
            onChange={(event) => setDate(event.target.value)}
          />
        </div>
        <div className="field composer-text-field">
          <label className="field-label" htmlFor={`${ids}-text`}>
            {editing ? 'Your entry' : 'How was your day?'}
          </label>
          <textarea
            id={`${ids}-text`}
            className="textarea"
            value={description}
            maxLength={MAX_DESCRIPTION_LENGTH}
            placeholder="Write about a moment worth remembering…"
            onChange={(event) => {
              setDescription(event.target.value)
              setError(null)
            }}
          />
          <span className="field-hint composer-count">
            {description.length.toLocaleString()} / {MAX_DESCRIPTION_LENGTH.toLocaleString()}
          </span>
        </div>
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      <div className="composer-actions">
        {isDemo && <span className="field-hint">The demo account cannot post.</span>}
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={saving || processing || isDemo}>
          {saving && <Spinner small label="Saving" />}
          {editing ? 'Save changes' : 'Post entry'}
        </button>
      </div>
    </form>
  )
}
