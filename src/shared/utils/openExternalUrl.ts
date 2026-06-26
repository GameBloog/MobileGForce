import { Linking } from "react-native"

/**
 * Abre uma URL externa apenas se o esquema for http(s).
 *
 * URLs vindas do backend podem conter esquemas perigosos (javascript:, file:,
 * intent:, etc.). Validamos o esquema antes de delegar ao `Linking.openURL`
 * para evitar abertura de esquemas não confiáveis. URLs inválidas ou ausentes
 * são ignoradas silenciosamente (com log).
 */
export function openExternalUrl(url?: string): void {
  if (!url || typeof url !== "string") {
    console.warn("[openExternalUrl] URL ausente ou inválida, ignorando")
    return
  }

  const normalized = url.trim().toLowerCase()
  if (!normalized.startsWith("https://") && !normalized.startsWith("http://")) {
    console.warn("[openExternalUrl] esquema de URL não permitido, ignorando")
    return
  }

  void Linking.openURL(url)
}
