import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { errorMessage } from '../api'

export interface AsyncState<T> {
  data: T | undefined
  error: string | null
  loading: boolean
  reload: () => void
  /** Updates the loaded data in place, e.g. after a successful change. */
  setData: Dispatch<SetStateAction<T | undefined>>
}

/** Runs `load` on mount and whenever `deps` change, ignoring results that arrive late. */
export function useAsync<T>(load: () => Promise<T>, deps: readonly unknown[] = []): AsyncState<T> {
  const [data, setData] = useState<T>()
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [attempt, setAttempt] = useState(0)
  const loadRef = useRef(load)
  loadRef.current = load

  useEffect(() => {
    let current = true
    setLoading(true)
    setError(null)
    loadRef.current().then(
      (result) => {
        if (!current) return
        setData(result)
        setLoading(false)
      },
      (err: unknown) => {
        if (!current) return
        setError(errorMessage(err))
        setLoading(false)
      },
    )
    return () => {
      current = false
    }
  }, [attempt, ...deps])

  const reload = useCallback(() => setAttempt((n) => n + 1), [])
  return { data, error, loading, reload, setData }
}
