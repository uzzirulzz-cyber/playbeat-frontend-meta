import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

export interface SessionUser {
  name: string
  email: string
}

const AUTH_KEY = 'pb_console_auth_v1'

interface AuthCtx {
  user: SessionUser | null
  login: (email: string, name?: string) => void
  logout: () => void
}

const Ctx = createContext<AuthCtx | null>(null)

function load(): SessionUser | null {
  try {
    const raw = localStorage.getItem(AUTH_KEY)
    return raw ? (JSON.parse(raw) as SessionUser) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(load)

  const login = useCallback((email: string, name?: string) => {
    const derived = name?.trim()
      ? name.trim()
      : email
          .split('@')[0]
          .replace(/[._-]+/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase())
    const u = { name: derived, email }
    localStorage.setItem(AUTH_KEY, JSON.stringify(u))
    setUser(u)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_KEY)
    setUser(null)
  }, [])

  return <Ctx.Provider value={{ user, login, logout }}>{children}</Ctx.Provider>
}

export function useAuth() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAuth outside provider')
  return ctx
}
