/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { UNAUTHORIZED_EVENT, clearToken, getToken, login as apiLogin, setToken } from './api'

export type AuthStatus = 'loading' | 'anon' | 'authed'

interface AuthCtx {
  status: AuthStatus
  /** Why the user is on the login screen — 'expired' after a 401 mid-session. */
  reason: 'expired' | null
  login: (username: string, password: string) => Promise<void>
  logout: () => void
}

const Ctx = createContext<AuthCtx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(() => (getToken() ? 'authed' : 'anon'))
  const [reason, setReason] = useState<'expired' | null>(null)

  useEffect(() => {
    const onUnauthorized = () => {
      clearToken()
      setReason('expired')
      setStatus('anon')
    }
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
  }, [])

  const login = useCallback(async (username: string, password: string) => {
    const res = await apiLogin(username, password)
    setToken(res.token)
    setReason(null)
    setStatus('authed')
  }, [])

  const logout = useCallback(() => {
    clearToken()
    setReason(null)
    setStatus('anon')
  }, [])

  const value = useMemo<AuthCtx>(() => ({ status, reason, login, logout }), [status, reason, login, logout])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth(): AuthCtx {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
