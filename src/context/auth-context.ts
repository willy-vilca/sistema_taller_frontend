import { createContext } from 'react'
import type { AuthenticatedUser } from '../types/api'

export interface AuthContextValue {
  user: AuthenticatedUser | null
  isAuthenticated: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)
