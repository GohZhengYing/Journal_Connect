import axios from 'axios'

const TOKEN_KEY = 'jc_token'

// Keys the previous version of the app stored; its tokens no longer work.
localStorage.removeItem('token')
localStorage.removeItem('username')

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
})

http.interceptors.request.use((request) => {
  const token = tokenStore.get()
  if (token) request.headers.Authorization = `Bearer ${token}`
  return request
})

let onUnauthorized: (() => void) | undefined

/** Called when the server says the session is no longer valid. */
export function setUnauthorizedHandler(handler: () => void): void {
  onUnauthorized = handler
}

http.interceptors.response.use(undefined, (error: unknown) => {
  if (axios.isAxiosError(error) && error.response?.status === 401 && tokenStore.get()) {
    tokenStore.clear()
    onUnauthorized?.()
  }
  return Promise.reject(error)
})

/** The server's explanation of a failed request, or a friendly fallback. */
export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = (error.response?.data as { message?: unknown } | undefined)?.message
    if (typeof message === 'string' && message) return message
    if (!error.response) return 'Cannot reach Journal Connect. Check your connection and try again.'
  }
  return 'Something went wrong. Please try again.'
}

/** The form field a failed request was about, if the server named one. */
export function errorField(error: unknown): string | undefined {
  if (!axios.isAxiosError(error)) return undefined
  const field = (error.response?.data as { field?: unknown } | undefined)?.field
  return typeof field === 'string' ? field : undefined
}
