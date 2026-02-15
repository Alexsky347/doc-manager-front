import { keycloakService } from '@/services/keycloakService'
import type { LoginCredentials } from '@/types/auth'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

interface AuthContextType {
  isAuthenticated: boolean
  accessToken: string | null
  login: (credentials: LoginCredentials) => Promise<void>
  logout: () => Promise<void>
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

// Security: Tokens are stored in localStorage for persistence.
// Additional XSS protection is provided via Content Security Policy (CSP) headers.
// For maximum security in production, consider using httpOnly cookies via a backend proxy.
const TOKEN_KEY = 'auth_access_token'
const REFRESH_TOKEN_KEY = 'auth_refresh_token'

export function AuthProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [refreshToken, setRefreshToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Load tokens from localStorage on mount
    const storedToken = localStorage.getItem(TOKEN_KEY)
    const storedRefreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)
    
    if (storedToken) {
      setAccessToken(storedToken)
    }
    if (storedRefreshToken) {
      setRefreshToken(storedRefreshToken)
    }
    
    setIsLoading(false)
  }, [])

  const login = async (credentials: LoginCredentials) => {
    const tokens = await keycloakService.login(credentials)
    
    setAccessToken(tokens.accessToken)
    localStorage.setItem(TOKEN_KEY, tokens.accessToken)
    
    if (tokens.refreshToken) {
      setRefreshToken(tokens.refreshToken)
      localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken)
    }
  }

  const logout = async () => {
    if (refreshToken) {
      try {
        await keycloakService.logout(refreshToken)
      } catch (error) {
        console.error('Logout error:', error)
      }
    }
    
    setAccessToken(null)
    setRefreshToken(null)
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(REFRESH_TOKEN_KEY)
  }

  const contextValue = useMemo(
    () => ({
      isAuthenticated: !!accessToken,
      accessToken,
      login,
      logout,
      isLoading,
    }),
    [accessToken, isLoading],
  )

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
