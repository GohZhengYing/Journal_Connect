// These rules mirror server/src/lib/validation.ts. Keep the two in step.
// Each check returns an error message, or null when the value is fine.

export type Check = string | null

const NAME_PATTERN = /^[\p{L}\p{N} ]+$/u
const USERNAME_PATTERN = /^[\p{L}\p{N}_]+$/u
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const MAX_DESCRIPTION_LENGTH = 5000

export function checkName(name: string): Check {
  const value = name.trim()
  if (!value) return 'Please enter your name'
  if (value.length > 25) return 'Your name can be at most 25 characters'
  if (!NAME_PATTERN.test(value)) return 'Your name can only contain letters, numbers and spaces'
  return null
}

export function checkUsername(username: string): Check {
  const value = username.trim()
  if (value.length < 3) return 'Your username needs at least 3 characters'
  if (value.length > 25) return 'Your username can be at most 25 characters'
  if (!USERNAME_PATTERN.test(value)) {
    return 'Use only letters, numbers and underscores'
  }
  return null
}

export function checkEmail(email: string): Check {
  const value = email.trim()
  if (value.length > 254 || !EMAIL_PATTERN.test(value)) return 'Please enter a valid email address'
  return null
}

export function checkPassword(password: string): Check {
  if (password.length < 8) return 'Use at least 8 characters'
  if (password.length > 72) return 'Use at most 72 characters'
  return null
}

export function checkConfirmation(value: string, confirmation: string): Check {
  return value === confirmation ? null : 'The passwords do not match'
}

export function checkDescription(description: string): Check {
  const value = description.trim()
  if (!value) return 'Write a few words about your day'
  if (value.length > MAX_DESCRIPTION_LENGTH) {
    return `Entries can be at most ${MAX_DESCRIPTION_LENGTH} characters`
  }
  return null
}

/** Keeps only the failed checks, keyed by field. */
export function failures<K extends string>(checks: Record<K, Check>): Partial<Record<K, string>> {
  const result: Partial<Record<K, string>> = {}
  for (const key of Object.keys(checks) as K[]) {
    const message = checks[key]
    if (message) result[key] = message
  }
  return result
}
