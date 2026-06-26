import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import * as SecureStore from "expo-secure-store"
import { authApi } from "../modules/auth/api"
import {
  ApiStatusError,
  getSessionToken,
  setLegalPendingHandler,
  setSessionToken,
  setUnauthorizedHandler,
} from "../shared/api/client"
import type { LoginDTO, User } from "../shared/contracts/types"

interface AuthContextValue {
  user: User | null
  token: string | null
  isLoading: boolean
  bootError: string | null
  legalPending: boolean
  login: (data: LoginDTO) => Promise<void>
  logout: () => Promise<void>
  retryBoot: () => void
}

const TOKEN_KEY = "gforce.mobile.token"
const USER_KEY = "gforce.mobile.user"

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

async function persistSession(token: string, user: User) {
  await SecureStore.setItemAsync(TOKEN_KEY, token)
  await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user))
}

async function clearPersistedSession() {
  await SecureStore.deleteItemAsync(TOKEN_KEY)
  await SecureStore.deleteItemAsync(USER_KEY)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [bootError, setBootError] = useState<string | null>(null)
  const [legalPending, setLegalPending] = useState(false)
  const refreshPromiseRef = useRef<Promise<boolean> | null>(null)

  const clearLocalSession = useCallback(async () => {
    setSessionToken(null)
    setToken(null)
    setUser(null)
    setBootError(null)
    setLegalPending(false)
    await clearPersistedSession()
  }, [])

  const logout = useCallback(async () => {
    await authApi.logout().catch(() => {})
    await clearLocalSession()
  }, [clearLocalSession])

  const applySession = useCallback(async (sessionToken: string, sessionUser: User) => {
    setSessionToken(sessionToken)
    setToken(sessionToken)
    setUser(sessionUser)
    setLegalPending(Boolean(sessionUser.requiresLegalAcceptance))
    await persistSession(sessionToken, sessionUser)
  }, [])

  const login = useCallback(async (data: LoginDTO) => {
    const response = await authApi.login(data)
    await applySession(response.token, response.user)
  }, [applySession])

  useEffect(() => {
    setUnauthorizedHandler(async () => {
      if (!refreshPromiseRef.current) {
        refreshPromiseRef.current = (async () => {
          try {
            setSessionToken(null)
            const response = await authApi.refresh()
            await applySession(response.token, response.user)
            return true
          } catch {
            await clearLocalSession()
            return false
          } finally {
            refreshPromiseRef.current = null
          }
        })()
      }

      return refreshPromiseRef.current
    })

    return () => {
      setUnauthorizedHandler(null)
    }
  }, [applySession, clearLocalSession])

  useEffect(() => {
    setLegalPendingHandler(() => {
      setLegalPending(true)
    })

    return () => {
      setLegalPendingHandler(null)
    }
  }, [])

  const runRestore = useCallback(async () => {
    setIsLoading(true)
    setBootError(null)
    setLegalPending(false)

    try {
      const storedToken = await SecureStore.getItemAsync(TOKEN_KEY)
      const storedUser = await SecureStore.getItemAsync(USER_KEY)

      if (!storedToken || !storedUser) {
        await clearLocalSession()
        return
      }

      setSessionToken(storedToken)
      const me = await authApi.me()
      await applySession(getSessionToken() || storedToken, me)
    } catch (error) {
      await clearLocalSession()
      if (error instanceof ApiStatusError && error.status === 401) {
        return
      }
      const message =
        error instanceof Error
          ? error.message
          : "Erro ao carregar o aplicativo. Tente novamente."
      setBootError(message)
    } finally {
      setIsLoading(false)
    }
  }, [applySession, clearLocalSession])

  useEffect(() => {
    void runRestore()
  }, [runRestore])

  const retryBoot = useCallback(() => {
    void runRestore()
  }, [runRestore])

  useEffect(() => {
    if (!isLoading && !token) {
      setSessionToken(null)
    }
  }, [isLoading, token])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isLoading,
      bootError,
      legalPending,
      login,
      logout,
      retryBoot,
    }),
    [user, token, isLoading, bootError, legalPending, login, logout, retryBoot],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth deve ser usado dentro de AuthProvider")
  }
  return context
}
