import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { tallerApi } from '../api/taller-api'
import { tokenStorage } from '../api/http'
import type { AuthenticatedUser } from '../types/api'
import { AuthContext } from './auth-context'

const SESSION_KEY = 'taller_session'

function restoreSession(): AuthenticatedUser | null {
  try {
    const saved = localStorage.getItem(SESSION_KEY)
    return saved ? (JSON.parse(saved) as AuthenticatedUser) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthenticatedUser | null>(restoreSession)

  const logout = useCallback(() => {
    tokenStorage.clear()
    localStorage.removeItem(SESSION_KEY)
    setUser(null)
  }, [])

  const login = useCallback(async (username: string, password: string) => {
    const response = await tallerApi.auth.login(username, password)
    tokenStorage.set(response.accessToken)
    localStorage.setItem(SESSION_KEY, JSON.stringify(response.user))
    setUser(response.user)
  }, [])

  useEffect(() => {
    window.addEventListener('taller:unauthorized', logout)
    return () => window.removeEventListener('taller:unauthorized', logout)
  }, [logout])

  const value = useMemo(
    () => ({ user, isAuthenticated: Boolean(user), login, logout }),
    [login, logout, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
