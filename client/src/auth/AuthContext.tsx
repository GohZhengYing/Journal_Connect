import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, setUnauthorizedHandler, tokenStore, type Me } from '../api'

/** The shared demo account can look around but not change anything. */
export const DEMO_USERNAME = 'username'

type Status = 'loading' | 'signedIn' | 'signedOut'

interface AuthValue {
  status: Status
  user: Me | null
  isDemo: boolean
  signIn: (token: string, user: Me) => void
  signOut: () => void
  setUser: (user: Me) => void
  /** Re-reads the user, e.g. after their friend count changes. */
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<Me | null>(null)
  const [status, setStatus] = useState<Status>(tokenStore.get() ? 'loading' : 'signedOut')

  const signOut = useCallback(() => {
    tokenStore.clear()
    setUserState(null)
    setStatus('signedOut')
  }, [])

  const signIn = useCallback((token: string, me: Me) => {
    tokenStore.set(token)
    setUserState(me)
    setStatus('signedIn')
  }, [])

  const setUser = useCallback((me: Me) => setUserState(me), [])

  const refresh = useCallback(async () => {
    try {
      setUserState(await api.me())
    } catch {
      // A 401 signs out through the unauthorized handler; other failures keep the old data.
    }
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(signOut)
    if (!tokenStore.get()) return
    api.me().then(
      (me) => {
        setUserState(me)
        setStatus('signedIn')
      },
      () => signOut(),
    )
  }, [signOut])

  const value = useMemo<AuthValue>(
    () => ({
      status,
      user,
      isDemo: user?.username === DEMO_USERNAME,
      signIn,
      signOut,
      setUser,
      refresh,
    }),
    [status, user, signIn, signOut, setUser, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>')
  return value
}

/** The signed-in user. Only use on pages behind <RequireAuth>. */
export function useMe(): Me {
  const { user } = useAuth()
  if (!user) throw new Error('useMe needs a signed-in user')
  return user
}
