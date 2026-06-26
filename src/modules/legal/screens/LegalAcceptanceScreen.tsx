import { useEffect, useMemo, useState } from "react"
import { Alert, RefreshControl, ScrollView, StyleSheet, Text } from "react-native"
import { Ionicons } from "@expo/vector-icons"
import { legalApi } from "../api"
import { AppBadge } from "../../../shared/components/AppBadge"
import { AppButton } from "../../../shared/components/AppButton"
import { AppCard } from "../../../shared/components/AppCard"
import { StatusView } from "../../../shared/components/StatusView"
import type { LegalDocumentsResponse } from "../../../shared/contracts/types"
import { colors, spacing } from "../../../shared/theme/tokens"
import { formatDate } from "../../../shared/utils/format"

interface LegalAcceptanceScreenProps {
  onAccepted: () => void
  onLogout: () => void
}

const documentLabel = (type: string) =>
  type === "TERMS_OF_USE" ? "Termos de uso" : "Política de privacidade"

const compactContent = (value: string) => {
  const trimmed = value.trim().replace(/\s+/g, " ")
  if (trimmed.length <= 520) return trimmed
  return `${trimmed.slice(0, 520)}...`
}

export function LegalAcceptanceScreen({
  onAccepted,
  onLogout,
}: LegalAcceptanceScreenProps) {
  const [data, setData] = useState<LegalDocumentsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  const load = async (mode: "initial" | "refresh" = "initial") => {
    if (mode === "initial") setLoading(true)
    if (mode === "refresh") setRefreshing(true)

    try {
      const response = await legalApi.currentDocuments()
      setData(response)
      setError("")
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Erro ao carregar documentos legais",
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const acceptedDocuments = useMemo(
    () =>
      data?.documents.map((document) => ({
        documentType: document.documentType,
        version: document.version,
      })) ?? [],
    [data?.documents],
  )

  const handleAccept = async () => {
    if (acceptedDocuments.length < 2) {
      Alert.alert(
        "Documentos indisponíveis",
        "Não foi possível localizar os documentos atuais. Tente recarregar.",
      )
      return
    }

    setSubmitting(true)
    try {
      await legalApi.accept(acceptedDocuments)
      onAccepted()
    } catch (acceptError) {
      Alert.alert(
        "Erro ao registrar aceite",
        acceptError instanceof Error ? acceptError.message : "Erro inesperado",
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (loading && !data) {
    return (
      <StatusView
        loading
        title="Carregando documentos"
        description="Buscando termos e política de privacidade atuais."
      />
    )
  }

  if (error && !data) {
    return (
      <StatusView
        title="Não foi possível carregar o aceite"
        description={error}
        actionLabel="Tentar novamente"
        onAction={() => {
          void load()
        }}
      />
    )
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            void load("refresh")
          }}
          tintColor={colors.accent}
        />
      }
    >
      <AppCard
        tone="accent"
        eyebrow="Aceite obrigatório"
        title="Revise os documentos legais para continuar"
        subtitle="Seu acesso ao app fica bloqueado até registrar o aceite dos documentos atuais."
      >
        <AppBadge label="LGPD" variant="accent" />
      </AppCard>

      {data?.documents.map((document) => (
        <AppCard
          key={document.id}
          title={document.title}
          subtitle={`${documentLabel(document.documentType)} • versão ${document.version}`}
        >
          <Text style={styles.meta}>
            Publicado em {formatDate(document.publishedAt)}
          </Text>
          <Text selectable style={styles.documentText}>
            {compactContent(document.content)}
          </Text>
        </AppCard>
      ))}

      <AppCard title="Controlador dos dados" subtitle={data?.controller.name}>
        <Text selectable style={styles.infoText}>
          Documento: {data?.controller.document}
        </Text>
        <Text selectable style={styles.infoText}>
          Contato de privacidade: {data?.controller.privacyContact}
        </Text>
        <Text selectable style={styles.infoText}>
          Endereço: {data?.controller.address}
        </Text>
      </AppCard>

      <AppButton
        title="Aceitar e continuar"
        description="Registrar aceite dos documentos atuais"
        icon={<Ionicons name="checkmark-circle-outline" size={18} color={colors.background} />}
        onPress={handleAccept}
        loading={submitting}
      />
      <AppButton
        title="Sair"
        variant="ghost"
        icon={<Ionicons name="log-out-outline" size={18} color={colors.textSoft} />}
        onPress={onLogout}
      />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  meta: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: spacing.sm,
  },
  documentText: {
    color: colors.textSoft,
    fontSize: 14,
    lineHeight: 21,
  },
  infoText: {
    color: colors.textSoft,
    fontSize: 13,
    lineHeight: 20,
    marginBottom: spacing.xs,
  },
})
