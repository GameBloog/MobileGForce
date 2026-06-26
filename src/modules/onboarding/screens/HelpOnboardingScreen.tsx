import { useEffect, useState } from "react"
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native"
import { Ionicons } from "@expo/vector-icons"
import { onboardingApi } from "../api"
import { AppBadge } from "../../../shared/components/AppBadge"
import { AppButton } from "../../../shared/components/AppButton"
import { AppCard } from "../../../shared/components/AppCard"
import { AppProgressBar } from "../../../shared/components/AppProgressBar"
import { StatusView } from "../../../shared/components/StatusView"
import type { OnboardingResponse } from "../../../shared/contracts/types"
import { colors, spacing } from "../../../shared/theme/tokens"
import type { AppTab, ScreenScrollHandler } from "../../../app/types"

interface HelpOnboardingScreenProps {
  onNavigate: (tab: AppTab) => void
  onBack: () => void
  onScroll?: ScreenScrollHandler
}

const stepLabel = (key: string) =>
  key
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase())

export function HelpOnboardingScreen({
  onNavigate,
  onBack,
  onScroll,
}: HelpOnboardingScreenProps) {
  const [data, setData] = useState<OnboardingResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [submitting, setSubmitting] = useState("")
  const [error, setError] = useState("")

  const load = async (mode: "initial" | "refresh" = "initial") => {
    if (mode === "initial") setLoading(true)
    if (mode === "refresh") setRefreshing(true)

    try {
      const response = await onboardingApi.get()
      setData(response)
      setError("")
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Erro ao carregar ajuda")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const completed = data?.checklist.filter((item) => item.completed).length ?? 0
  const total = data?.checklist.length ?? 0
  const progress = total > 0 ? Math.round((completed / total) * 100) : 0

  const handleRestart = async () => {
    setSubmitting("restart")
    try {
      const response = await onboardingApi.restart()
      setData(response)
    } catch (restartError) {
      Alert.alert(
        "Erro ao reiniciar",
        restartError instanceof Error ? restartError.message : "Erro inesperado",
      )
    } finally {
      setSubmitting("")
    }
  }

  const handleCompleteStep = async (key: string) => {
    setSubmitting(key)
    try {
      const response = await onboardingApi.progress(key)
      setData(response)
    } catch (progressError) {
      Alert.alert(
        "Erro ao atualizar progresso",
        progressError instanceof Error ? progressError.message : "Erro inesperado",
      )
    } finally {
      setSubmitting("")
    }
  }

  if (loading && !data) {
    return (
      <StatusView
        loading
        title="Carregando ajuda"
        description="Buscando checklist e orientação do aluno."
      />
    )
  }

  if (error && !data) {
    return (
      <StatusView
        title="Não foi possível carregar a ajuda"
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
        eyebrow="Ajuda"
        title="Seu guia rápido no app"
        subtitle="Acompanhe as ações essenciais e refaça o onboarding quando precisar."
      >
        <AppProgressBar
          value={progress}
          label="Checklist do aluno"
          helper={`${completed}/${total} itens concluídos`}
        />
      </AppCard>

      <AppCard title="Fluxo sugerido" subtitle="Passos principais para começar bem">
        {data?.flow.steps.map((step) => (
          <View key={step} style={styles.stepRow}>
            <Ionicons name="ellipse-outline" size={16} color={colors.accent} />
            <Text style={styles.stepText}>{stepLabel(step)}</Text>
          </View>
        ))}
      </AppCard>

      <AppCard title="Checklist" subtitle="Itens marcados automaticamente conforme você usa o app">
        {data?.checklist.map((item) => (
          <View key={item.key} style={styles.checklistItem}>
            <View style={styles.checklistTextWrap}>
              <AppBadge
                label={item.completed ? "Concluído" : "Pendente"}
                variant={item.completed ? "success" : "warning"}
              />
              <Text style={styles.itemTitle}>{item.label}</Text>
              <Text style={styles.itemDescription}>{item.description}</Text>
            </View>
            {!item.completed ? (
              <AppButton
                title="Marcar"
                compact
                variant="secondary"
                loading={submitting === item.key}
                onPress={() => {
                  void handleCompleteStep(item.key)
                }}
              />
            ) : null}
          </View>
        ))}
      </AppCard>

      <AppCard title="Atalhos úteis" subtitle="Volte direto para a área que quer revisar">
        <View style={styles.actionGrid}>
          <AppButton title="Treino" variant="secondary" onPress={() => onNavigate("treino")} style={styles.actionButton} />
          <AppButton title="Dieta" variant="secondary" onPress={() => onNavigate("dieta")} style={styles.actionButton} />
          <AppButton title="Perfil" variant="secondary" onPress={() => onNavigate("perfil")} style={styles.actionButton} />
          <AppButton title="Evolução" variant="secondary" onPress={() => onNavigate("evolucao")} style={styles.actionButton} />
        </View>
      </AppCard>

      <AppButton
        title="Reiniciar onboarding"
        variant="ghost"
        loading={submitting === "restart"}
        onPress={() => {
          void handleRestart()
        }}
      />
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
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  stepText: {
    color: colors.textSoft,
    fontSize: 14,
    fontWeight: "700",
    marginLeft: spacing.sm,
  },
  checklistItem: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: spacing.md,
    marginBottom: spacing.md,
  },
  checklistTextWrap: {
    marginBottom: spacing.sm,
  },
  itemTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "900",
    marginTop: spacing.xs,
  },
  itemDescription: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  actionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  actionButton: {
    width: "48%",
  },
})
