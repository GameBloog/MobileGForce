import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import * as SecureStore from "expo-secure-store"
import { authApi } from "../modules/auth/api"
import { setSessionToken, setUnauthorizedHandler } from "../shared/api/client"
import type { LoginDTO, User } from "../shared/contracts/types"

interface AuthContextValue {
  user: User | null
  token: string | null
  isLoading: boolean
  bootError: string | null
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

  const logout = useCallback(async () => {
    setSessionToken(null)
    setToken(null)
    setUser(null)
    setBootError(null)
    await clearPersistedSession()
  }, [])

  const login = useCallback(async (data: LoginDTO) => {
    const response = await authApi.login(data)
    setSessionToken(response.token)
    setToken(response.token)
    setUser(response.user)
    await persistSession(response.token, response.user)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      void logout()
    })

    return () => {
      setUnauthorizedHandler(null)
    }
  }, [logout])

  const runRestore = useCallback(async () => {
    setIsLoading(true)
    setBootError(null)

    try {
      const storedToken = await SecureStore.getItemAsync(TOKEN_KEY)
      const storedUser = await SecureStore.getItemAsync(USER_KEY)

      if (!storedToken || !storedUser) {
        return
      }

      setSessionToken(storedToken)
      const me = await authApi.me()
      setToken(storedToken)
      setUser(me)
      await persistSession(storedToken, me)
    } catch (error) {
      await logout()
      const message =
        error instanceof Error
          ? error.message
          : "Erro ao carregar o aplicativo. Tente novamente."
      setBootError(message)
    } finally {
      setIsLoading(false)
    }
  }, [logout])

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
      login,
      logout,
      retryBoot,
    }),
    [user, token, isLoading, bootError, login, logout, retryBoot],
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
