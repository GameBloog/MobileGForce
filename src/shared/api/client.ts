type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE"

type QueryValue = string | number | boolean | null | undefined

interface RequestOptions {
  method?: HttpMethod
  body?: unknown
  query?: Record<string, QueryValue>
}

let sessionToken: string | null = null
let unauthorizedHandler: (() => void | Promise<void>) | null = null

const getBaseUrl = () => {
  const value = process.env.EXPO_PUBLIC_API_URL
  if (!value) {
    throw new Error("Defina EXPO_PUBLIC_API_URL para usar o app mobile")
  }
  return value.replace(/\/$/, "")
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

const getErrorMessage = (status: number, payload: any) => {
  const serverMessage =
    typeof payload?.error === "string"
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

export const setUnauthorizedHandler = (
  handler: (() => void | Promise<void>) | null,
) => {
  unauthorizedHandler = handler
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const url = `${getBaseUrl()}${path}${buildQuery(options.query)}`

  let response: Response
  try {
    response = await fetch(url, {
      method: options.method || "GET",
      headers: getHeaders(options.body),
      body:
        options.body === undefined
          ? undefined
          : options.body instanceof FormData
            ? options.body
            : JSON.stringify(options.body),
    })
  } catch {
    throw new Error("Servidor não respondeu. Verifique sua conexão.")
  }

  const text = await response.text()
  const payload = text ? JSON.parse(text) : null

  if (!response.ok) {
    if (response.status === 401 && unauthorizedHandler) {
      await unauthorizedHandler()
    }
    throw new Error(getErrorMessage(response.status, payload))
  }

  return payload as T
}
