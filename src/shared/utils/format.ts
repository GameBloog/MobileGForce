import type { MetricaEvolucao } from "../contracts/types"

const shortDateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
})

const dateTimeFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
})

export const formatDate = (value?: string | null) => {
  if (!value) return "-"
  return shortDateFormatter.format(new Date(value))
}

export const formatDateTime = (value?: string | null) => {
  if (!value) return "-"
  return dateTimeFormatter.format(new Date(value))
}

export const toCommaSeparated = (values?: string[] | null) =>
  values?.filter(Boolean).join(", ") || ""

export const fromCommaSeparated = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)

export const parseOptionalNumber = (value: string) => {
  const trimmed = value.trim().replace(",", ".")
  if (!trimmed) return undefined
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : undefined
}

export const isNotFoundError = (error: unknown) =>
  error instanceof Error &&
  error.message.toLowerCase().includes("não encontrado")

export const getMetricLabel = (metric: MetricaEvolucao) => {
  switch (metric) {
    case "pesoKg":
      return "Peso"
    case "cinturaCm":
      return "Cintura"
    case "quadrilCm":
      return "Quadril"
    case "pescocoCm":
      return "Pescoço"
    case "percentualGordura":
      return "% Gordura"
    case "massaMuscularKg":
      return "Massa muscular"
    case "bracoEsquerdoCm":
      return "Braço esq."
    case "bracoDireitoCm":
      return "Braço dir."
    case "pernaEsquerdaCm":
      return "Perna esq."
    case "pernaDireitaCm":
      return "Perna dir."
    default:
      return metric
  }
}

export const formatMetricValue = (
  metric: MetricaEvolucao,
  value?: number | null,
) => {
  if (value === null || value === undefined) return "-"
  const unit = metric === "percentualGordura" ? "%" : "cm"
  if (metric === "pesoKg" || metric === "massaMuscularKg") {
    return `${value} kg`
  }
  return `${value} ${unit}`
}

export const formatDayOfWeek = (day?: number | null) => {
  switch (day) {
    case 1:
      return "Segunda"
    case 2:
      return "Terça"
    case 3:
      return "Quarta"
    case 4:
      return "Quinta"
    case 5:
      return "Sexta"
    case 6:
      return "Sábado"
    case 7:
      return "Domingo"
    default:
      return "Livre"
  }
}

export const cleanPayload = <T extends Record<string, unknown>>(data: T) =>
  Object.entries(data).reduce<Record<string, unknown>>((acc, [key, value]) => {
    if (value === undefined || value === null || value === "") {
      return acc
    }
    if (Array.isArray(value) && value.length === 0) {
      return acc
    }
    acc[key] = value
    return acc
  }, {})
