import Constants from "expo-constants"

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE"

type QueryValue = string | number | boolean | null | undefined

interface RequestOptions {
  method?: HttpMethod
  body?: unknown
  query?: Record<string, QueryValue>
  skipUnauthorizedHandler?: boolean
  allowNotFound?: boolean
}

let sessionToken: string | null = null
let unauthorizedHandler: (() => boolean | Promise<boolean>) | null = null
let legalPendingHandler: (() => void | Promise<void>) | null = null

export class ApiStatusError extends Error {
  status: number
  payload: unknown

  constructor(status: number, payload: unknown) {
    super(getErrorMessage(status, payload))
    this.name = "ApiStatusError"
    this.status = status
    this.payload = payload
  }
}

type LegacyManifest = {
  debuggerHost?: string
  packagerOpts?: {
    hostUri?: string
  }
}

const getDevServerHost = () => {
  const legacyManifest = Constants.manifest as LegacyManifest | null
  const hostCandidates = [
    Constants.expoConfig?.hostUri,
    legacyManifest?.debuggerHost,
    legacyManifest?.packagerOpts?.hostUri,
  ]

  for (const candidate of hostCandidates) {
    if (candidate) {
      return candidate
    }
  }

  return null
}

const rewriteLocalhostForDevice = (value: string) => {
  if (!__DEV__) {
    return value
  }

  const match = value.match(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(.*)$/i)
  if (!match) {
    return value
  }

  const devHost = getDevServerHost()
  if (!devHost) {
    return value
  }

  const hostUrl = new URL(`http://${devHost}`)
  const providedUrl = new URL(value)
  providedUrl.hostname = hostUrl.hostname

  if (!providedUrl.port && hostUrl.port) {
    providedUrl.port = hostUrl.port
  }

  return providedUrl.toString().replace(/\/+$/, "")
}

const getBaseUrl = () => {
  const value = process.env.EXPO_PUBLIC_API_URL
  if (!value) {
    throw new Error("Defina EXPO_PUBLIC_API_URL para usar o app mobile")
  }
  const trimmed = value.trim().replace(/\/+$/, "")
  return rewriteLocalhostForDevice(trimmed).replace(/\/+$/, "")
}

const buildQuery = (query?: Record<string, QueryValue>) => {
  if (!query) return ""
  const params = Object.entries(query)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(
      ([key, value]) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`,
    )
  return params.length ? `?${params.join("&")}` : ""
}

const getHeaders = (body?: unknown) => {
  const headers: Record<string, string> = {
    Accept: "application/json",
  }

  if (sessionToken) {
    headers.Authorization = `Bearer ${sessionToken}`
  }

  if (body && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json"
  }

  return headers
}

const parseResponsePayload = (text: string) => {
  if (!text) {
    return null
  }

  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

const getErrorMessage = (status: number, payload: any) => {
  const serverMessage =
    typeof payload === "string"
      ? payload
      : typeof payload?.error === "string"
      ? payload.error
      : typeof payload?.message === "string"
        ? payload.message
        : undefined

  if (serverMessage) {
    if (Array.isArray(payload?.details) && payload.details.length > 0) {
      const details = payload.details
        .map((detail: { campo?: string; mensagem?: string }) =>
          [detail.campo, detail.mensagem].filter(Boolean).join(": "),
        )
        .join(", ")
      return `${serverMessage} - ${details}`
    }
    return serverMessage
  }

  if (status === 401) return "Sessão expirada. Faça login novamente."
  if (status === 403) return "Você não tem permissão para acessar este recurso."
  if (status === 404) return "Recurso não encontrado."
  return "Erro inesperado ao comunicar com a API."
}

export const setSessionToken = (token: string | null) => {
  sessionToken = token
}

export const getSessionToken = () => sessionToken

export const setUnauthorizedHandler = (
  handler: (() => boolean | Promise<boolean>) | null,
) => {
  unauthorizedHandler = handler
}

export const setLegalPendingHandler = (
  handler: (() => void | Promise<void>) | null,
) => {
  legalPendingHandler = handler
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const baseUrl = getBaseUrl()
  const normalizedPath = path.startsWith("/") ? path : `/${path}`
  const url = `${baseUrl}${normalizedPath}${buildQuery(options.query)}`

  let response: Response
  try {
    response = await fetch(url, {
      method: options.method || "GET",
      credentials: "include",
      headers: getHeaders(options.body),
      body:
        options.body === undefined
          ? undefined
          : options.body instanceof FormData
            ? options.body
            : JSON.stringify(options.body),
    })
  } catch (error) {
    if (__DEV__) {
      console.warn("[apiRequest] Network error", {
        url,
        configuredBaseUrl: process.env.EXPO_PUBLIC_API_URL ?? null,
        error,
      })
    }

    const configuredBaseUrl = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "") ?? ""
    const isLocalhostUrl = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(
      configuredBaseUrl,
    )

    if (isLocalhostUrl && baseUrl === configuredBaseUrl) {
      throw new Error(
        "Servidor não respondeu. No mobile, troque EXPO_PUBLIC_API_URL de localhost para o IP da sua máquina.",
      )
    }

    throw new Error("Servidor não respondeu. Verifique sua conexão e a URL da API.")
  }

  const text = await response.text()
  const payload = parseResponsePayload(text)

  if (!response.ok) {
    if (response.status === 404 && options.allowNotFound) {
      return null as T
    }

    if (response.status === 451 && legalPendingHandler) {
      await legalPendingHandler()
    }

    if (
      response.status === 401 &&
      unauthorizedHandler &&
      !options.skipUnauthorizedHandler
    ) {
      const sessionRecovered = await unauthorizedHandler()
      if (sessionRecovered) {
        return apiRequest<T>(path, {
          ...options,
          skipUnauthorizedHandler: true,
        })
      }
    }

    throw new ApiStatusError(response.status, payload)
  }

  return payload as T
}
