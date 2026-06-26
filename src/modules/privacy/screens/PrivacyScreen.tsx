import { useEffect, useMemo, useState } from "react"
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native"
import { Ionicons } from "@expo/vector-icons"
import { privacyApi } from "../api"
import { AppBadge } from "../../../shared/components/AppBadge"
import { AppButton } from "../../../shared/components/AppButton"
import { AppCard } from "../../../shared/components/AppCard"
import { AppInput } from "../../../shared/components/AppInput"
import { StatusView } from "../../../shared/components/StatusView"
import type {
  DataSubjectRequest,
  DataSubjectRequestType,
  PrivacyPreferences,
} from "../../../shared/contracts/types"
import type { ScreenScrollHandler } from "../../../app/types"
import { colors, spacing } from "../../../shared/theme/tokens"
import { formatDateTime } from "../../../shared/utils/format"

interface PrivacyScreenProps {
  onBack: () => void
  onScroll?: ScreenScrollHandler
}

const requestOptions: { type: DataSubjectRequestType; label: string }[] = [
  { type: "EXPORT", label: "Exportar dados" },
  { type: "CORRECTION", label: "Corrigir dados" },
  { type: "CONSENT_REVOKE", label: "Revogar consentimento" },
  { type: "DELETE", label: "Excluir conta/dados" },
  { type: "OTHER", label: "Outro pedido" },
]

const requestStatusLabel = (status: string) => {
  const labels: Record<string, string> = {
    OPEN: "Aberto",
    IN_PROGRESS: "Em análise",
    COMPLETED: "Concluído",
    REJECTED: "Rejeitado",
    FAILED: "Falhou",
  }
  return labels[status] ?? status
}

const requestTypeLabel = (type: string) =>
  requestOptions.find((option) => option.type === type)?.label ?? type

export function PrivacyScreen({ onBack, onScroll }: PrivacyScreenProps) {
  const [preferences, setPreferences] = useState<PrivacyPreferences | null>(null)
  const [requests, setRequests] = useState<DataSubjectRequest[]>([])
  const [selectedType, setSelectedType] = useState<DataSubjectRequestType>("EXPORT")
  const [description, setDescription] = useState("")
  const [exportPreview, setExportPreview] = useState("")
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [submitting, setSubmitting] = useState("")
  const [error, setError] = useState("")

  const load = async (mode: "initial" | "refresh" = "initial") => {
    if (mode === "initial") setLoading(true)
    if (mode === "refresh") setRefreshing(true)

    try {
      const [latestPreferences, latestRequests] = await Promise.all([
        privacyApi.getPreferences(),
        privacyApi.listRequests(),
      ])
      setPreferences(latestPreferences)
      setRequests(latestRequests)
      setError("")
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Erro ao carregar privacidade",
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const consentItems = useMemo(
    () =>
      preferences
        ? [
            {
              key: "analyticsConsent" as const,
              title: "Analytics",
              description: "Permitir métricas de uso para melhorar o produto.",
              value: preferences.analyticsConsent,
            },
            {
              key: "marketingConsent" as const,
              title: "Marketing",
              description: "Permitir comunicações promocionais.",
              value: preferences.marketingConsent,
            },
            {
              key: "emailConsent" as const,
              title: "E-mail",
              description: "Permitir contato por e-mail.",
              value: preferences.emailConsent,
            },
            {
              key: "whatsappConsent" as const,
              title: "WhatsApp",
              description: "Permitir contato por WhatsApp.",
              value: preferences.whatsappConsent,
            },
          ]
        : [],
    [preferences],
  )

  const handleToggle = async (key: keyof PrivacyPreferences) => {
    if (!preferences) return
    setSubmitting(key)
    try {
      const updated = await privacyApi.updatePreferences({
        [key]: !preferences[key],
      })
      setPreferences(updated)
    } catch (toggleError) {
      Alert.alert(
        "Erro ao salvar preferência",
        toggleError instanceof Error ? toggleError.message : "Erro inesperado",
      )
    } finally {
      setSubmitting("")
    }
  }

  const handleCreateRequest = async () => {
    setSubmitting("request")
    try {
      await privacyApi.createRequest({
        type: selectedType,
        description: description.trim() || undefined,
      })
      setDescription("")
      await load("refresh")
    } catch (requestError) {
      Alert.alert(
        "Erro ao criar pedido",
        requestError instanceof Error ? requestError.message : "Erro inesperado",
      )
    } finally {
      setSubmitting("")
    }
  }

  const handleExport = async () => {
    setSubmitting("export")
    try {
      const exported = await privacyApi.exportData()
      setExportPreview(JSON.stringify(exported, null, 2).slice(0, 1800))
    } catch (exportError) {
      Alert.alert(
        "Erro ao exportar dados",
        exportError instanceof Error ? exportError.message : "Erro inesperado",
      )
    } finally {
      setSubmitting("")
    }
  }

  if (loading && !preferences) {
    return (
      <StatusView
        loading
        title="Carregando privacidade"
        description="Buscando consentimentos e pedidos LGPD."
      />
    )
  }

  if (error && !preferences) {
    return (
      <StatusView
        title="Não foi possível carregar privacidade"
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
      onScroll={onScroll}
      scrollEventThrottle={16}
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
        eyebrow="Privacidade"
        title="Controle seus consentimentos"
        subtitle="Gerencie preferências, pedidos de titular e exportação dos seus dados."
      >
        <AppBadge label="LGPD" variant="accent" />
      </AppCard>

      <AppCard title="Consentimentos" subtitle="Toque para ativar ou desativar">
        {consentItems.map((item) => (
          <View key={item.key} style={styles.preferenceRow}>
            <View style={styles.preferenceTextWrap}>
              <Text style={styles.preferenceTitle}>{item.title}</Text>
              <Text style={styles.preferenceDescription}>{item.description}</Text>
            </View>
            <AppButton
              title={item.value ? "Ativo" : "Inativo"}
              compact
              variant={item.value ? "primary" : "secondary"}
              loading={submitting === item.key}
              onPress={() => {
                void handleToggle(item.key)
              }}
            />
          </View>
        ))}
      </AppCard>

      <AppCard title="Novo pedido" subtitle="Solicite ações sobre seus dados pessoais">
        <View style={styles.requestGrid}>
          {requestOptions.map((option) => (
            <AppButton
              key={option.type}
              title={option.label}
              compact
              variant={selectedType === option.type ? "primary" : "secondary"}
              onPress={() => setSelectedType(option.type)}
              style={styles.requestButton}
            />
          ))}
        </View>
        <AppInput
          label="Descrição opcional"
          value={description}
          onChangeText={setDescription}
          placeholder="Explique o pedido se necessário"
          multiline
        />
        <AppButton
          title="Criar pedido"
          icon={<Ionicons name="send-outline" size={18} color={colors.background} />}
          loading={submitting === "request"}
          onPress={() => {
            void handleCreateRequest()
          }}
        />
      </AppCard>

      <AppCard title="Exportação" subtitle="Prévia dos dados retornados pela API">
        {exportPreview ? (
          <Text selectable style={styles.exportText}>{exportPreview}</Text>
        ) : (
          <Text style={styles.emptyText}>
            Toque em exportar para carregar uma prévia dos seus dados.
          </Text>
        )}
        <AppButton
          title="Exportar dados"
          variant="secondary"
          loading={submitting === "export"}
          onPress={() => {
            void handleExport()
          }}
        />
      </AppCard>

      <AppCard title="Pedidos recentes" subtitle="Acompanhe o status das solicitações">
        {requests.length > 0 ? (
          requests.map((request) => (
            <View key={request.id} style={styles.requestRow}>
              <View>
                <Text style={styles.requestTitle}>{requestTypeLabel(request.type)}</Text>
                <Text style={styles.requestMeta}>
                  {requestStatusLabel(request.status)} • {formatDateTime(request.createdAt)}
                </Text>
                {request.description ? (
                  <Text style={styles.requestDescription}>{request.description}</Text>
                ) : null}
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>Nenhum pedido criado ainda.</Text>
        )}
      </AppCard>

      <AppButton
        title="Voltar"
        variant="ghost"
        icon={<Ionicons name="arrow-back-outline" size={18} color={colors.textSoft} />}
        onPress={onBack}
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
  preferenceRow: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: spacing.md,
    marginBottom: spacing.md,
  },
  preferenceTextWrap: {
    marginBottom: spacing.sm,
  },
  preferenceTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "900",
  },
  preferenceDescription: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  requestGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  requestButton: {
    width: "48%",
  },
  exportText: {
    color: colors.textSoft,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: spacing.md,
  },
  requestRow: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: spacing.md,
    marginBottom: spacing.md,
  },
  requestTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "900",
  },
  requestMeta: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
  requestDescription: {
    color: colors.textSoft,
    fontSize: 13,
    lineHeight: 19,
    marginTop: spacing.xs,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: spacing.md,
  },
})
