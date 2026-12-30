import { HttpError } from './http'

// These rules mirror client/src/lib/validation.ts. Keep the two in step.

const NAME_PATTERN = /^[\p{L}\p{N} ]+$/u
const USERNAME_PATTERN = /^[\p{L}\p{N}_]+$/u
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
/** Base64 images are resized in the browser; this is a generous ceiling. */
const MAX_IMAGE_LENGTH = 4_000_000
export const MAX_DESCRIPTION_LENGTH = 5000

function str(value: unknown, field: string): string {
  if (typeof value !== 'string') throw new HttpError(400, `Please provide a ${field}`, field)
  return value
}

export function validName(value: unknown): string {
  const name = str(value, 'name').trim().replace(/\s+/g, ' ')
  if (!name) throw new HttpError(400, 'Please provide a name', 'name')
  if (name.length > 25) throw new HttpError(400, 'Your name can be at most 25 characters', 'name')
  if (!NAME_PATTERN.test(name)) {
    throw new HttpError(400, 'Your name can only contain letters, numbers and spaces', 'name')
  }
  return name
}

export function validUsername(value: unknown): string {
  const username = str(value, 'username').trim()
  if (username.length < 3) {
    throw new HttpError(400, 'Your username needs at least 3 characters', 'username')
  }
  if (username.length > 25) {
    throw new HttpError(400, 'Your username can be at most 25 characters', 'username')
  }
  if (!USERNAME_PATTERN.test(username)) {
    throw new HttpError(
      400,
      'Your username can only contain letters, numbers and underscores',
      'username',
    )
  }
  return username
}

export function validEmail(value: unknown): string {
  const email = str(value, 'email').trim()
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    throw new HttpError(400, 'Please provide a valid email address', 'email')
  }
  return email
}

export function validPassword(value: unknown, field = 'password'): string {
  const password = str(value, field)
  if (password.length < 8) {
    throw new HttpError(400, 'Your password needs at least 8 characters', field)
  }
  if (password.length > 72) {
    throw new HttpError(400, 'Your password can be at most 72 characters', field)
  }
  return password
}

export function validPostDate(value: unknown): string {
  const date = str(value, 'date')
  const parsed = new Date(`${date}T00:00:00Z`)
  if (!DATE_PATTERN.test(date) || Number.isNaN(parsed.getTime())) {
    throw new HttpError(400, 'Please pick a valid date', 'date')
  }
  return date
}

export function validDescription(value: unknown): string {
  const description = str(value, 'description').trim()
  if (!description) throw new HttpError(400, 'Write a few words about your day', 'description')
  if (description.length > MAX_DESCRIPTION_LENGTH) {
    throw new HttpError(
      400,
      `Entries can be at most ${MAX_DESCRIPTION_LENGTH} characters`,
      'description',
    )
  }
  return description
}

export function validImage(value: unknown): string {
  if (value === undefined || value === null || value === '') return ''
  const image = str(value, 'image')
  if (!image.startsWith('data:image/')) throw new HttpError(400, 'That file is not an image', 'image')
  if (image.length > MAX_IMAGE_LENGTH) throw new HttpError(413, 'That image is too large', 'image')
  return image
}

export function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
