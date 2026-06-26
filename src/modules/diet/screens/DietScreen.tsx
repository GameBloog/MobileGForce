import { useEffect, useMemo, useState } from "react"
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native"
import { Ionicons } from "@expo/vector-icons"
import { alunoApi } from "../../aluno/api"
import { dietApi } from "../api"
import { completeOnboardingItemQuietly } from "../../onboarding/api"
import { AppBadge } from "../../../shared/components/AppBadge"
import { AppButton } from "../../../shared/components/AppButton"
import { AppCard } from "../../../shared/components/AppCard"
import { GuidedSessionSummary } from "../../../shared/components/GuidedSessionSummary"
import { AppInput } from "../../../shared/components/AppInput"
import { AppMetricCard } from "../../../shared/components/AppMetricCard"
import { AppProgressBar } from "../../../shared/components/AppProgressBar"
import { StatusView } from "../../../shared/components/StatusView"
import type { DietaCheckin, DietaRefeicao, PlanoDieta } from "../../../shared/contracts/types"
import type { AppTab, ScreenScrollHandler } from "../../../app/types"
import { colors, radii, spacing } from "../../../shared/theme/tokens"
import { formatDateTime, formatDayOfWeek } from "../../../shared/utils/format"
import { buildGuidedSessionSummary } from "../../../shared/utils/guidedSession"

interface DietScreenProps {
  onNavigate: (tab: AppTab) => void
  onScroll?: ScreenScrollHandler
}

interface MealDraft {
  concluida: boolean
  observacaoAluno: string
}

function buildDrafts(checkin: DietaCheckin) {
  return checkin.refeicoes.reduce<Record<string, MealDraft>>((acc, meal) => {
    acc[meal.dietaRefeicaoId] = {
      concluida: meal.concluida,
      observacaoAluno: meal.observacaoAluno || "",
    }
    return acc
  }, {})
}

const getDraftCompletion = (
  checkin: DietaCheckin | null,
  drafts: Record<string, MealDraft>,
) => {
  if (!checkin || checkin.refeicoes.length === 0) return 0
  const done = checkin.refeicoes.filter(
    (item) => drafts[item.dietaRefeicaoId]?.concluida,
  ).length
  return Math.round((done / checkin.refeicoes.length) * 100)
}

const isMealDirty = (meal: DietaCheckin["refeicoes"][number], draft: MealDraft) =>
  meal.concluida !== draft.concluida ||
  (meal.observacaoAluno || "") !== draft.observacaoAluno.trim()

const getMealSummary = (meal: DietaRefeicao) => {
  return meal.itens.reduce(
    (acc, item) => {
      acc.calorias += item.calorias
      acc.proteinas += item.proteinas
      acc.carboidratos += item.carboidratos
      acc.gorduras += item.gorduras
      return acc
    },
    { calorias: 0, proteinas: 0, carboidratos: 0, gorduras: 0 },
  )
}

export function DietScreen({ onNavigate, onScroll }: DietScreenProps) {
  const [plano, setPlano] = useState<PlanoDieta | null>(null)
  const [checkins, setCheckins] = useState<DietaCheckin[]>([])
  const [selectedDayId, setSelectedDayId] = useState("")
  const [currentCheckin, setCurrentCheckin] = useState<DietaCheckin | null>(null)
  const [drafts, setDrafts] = useState<Record<string, MealDraft>>({})
  const [dayNote, setDayNote] = useState("")
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [submittingId, setSubmittingId] = useState("")
  const [error, setError] = useState("")

  const load = async (mode: "initial" | "refresh" = "initial") => {
    if (mode === "initial") {
      setLoading(true)
    } else {
      setRefreshing(true)
    }

    try {
      const aluno = await alunoApi.getMe()
      const [planoAtivo, latestCheckins] = await Promise.all([
        dietApi.getPlanoAtivo(aluno.id),
        dietApi.listCheckins(aluno.id, 20),
      ])

      const openCheckin = latestCheckins.find((item) => item.status === "INICIADO") || null

      setPlano(planoAtivo)
      setCheckins(latestCheckins)
      setCurrentCheckin(openCheckin)
      setError("")

      if (openCheckin) {
        setSelectedDayId(openCheckin.dietaDiaId)
        setDrafts(buildDrafts(openCheckin))
        setDayNote(openCheckin.observacaoDia || "")
      } else if (planoAtivo?.dias?.length) {
        setSelectedDayId((current) => current || planoAtivo.dias[0].id)
        setDrafts({})
        setDayNote("")
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Erro ao carregar dieta")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const selectedDay = useMemo(() => {
    if (currentCheckin) {
      return currentCheckin.dietaDia
    }
    return plano?.dias.find((dia) => dia.id === selectedDayId) || null
  }, [currentCheckin, plano, selectedDayId])

  const completion = useMemo(
    () => getDraftCompletion(currentCheckin, drafts),
    [currentCheckin, drafts],
  )
  const completedMeals =
    currentCheckin?.refeicoes.filter((item) => drafts[item.dietaRefeicaoId]?.concluida)
      .length || 0
  const totalMeals = currentCheckin?.refeicoes.length || selectedDay?.refeicoes.length || 0

  const guidedSummary = useMemo(() => {
    if (!currentCheckin) return null

    return buildGuidedSessionSummary({
      sessionKind: "diet",
      title: currentCheckin.dietaDia.titulo,
      itemSingularLabel: "refeição",
      itemPluralLabel: "refeições",
      saveFirstLabel: "Salvar alterações",
      continueLabel: "Continuar dieta",
      finalizeLabel: "Finalizar dia alimentar",
      items: currentCheckin.refeicoes.map((meal) => {
        const draft = drafts[meal.dietaRefeicaoId]
        return {
          id: meal.dietaRefeicaoId,
          label: meal.dietaRefeicao.nome,
          isComplete: Boolean(draft?.concluida),
          isDirty: draft ? isMealDirty(meal, draft) : false,
        }
      }),
    })
  }, [currentCheckin, drafts])

  const handleStart = async () => {
    if (!selectedDayId) {
      Alert.alert("Selecione um dia", "Escolha um dia alimentar antes de iniciar.")
      return
    }

    setSubmittingId("start")
    try {
      await dietApi.startCheckin(selectedDayId)
      await load()
    } catch (startError) {
      Alert.alert(
        "Erro ao iniciar dieta",
        startError instanceof Error ? startError.message : "Erro inesperado",
      )
    } finally {
      setSubmittingId("")
    }
  }

  const handleSaveMeal = async (mealId: string) => {
    if (!currentCheckin) return
    const draft = drafts[mealId]
    if (!draft) return

    setSubmittingId(mealId)
    try {
      await dietApi.updateRefeicao(currentCheckin.id, mealId, {
        concluida: draft.concluida,
        observacaoAluno: draft.observacaoAluno.trim() || undefined,
      })
      if (draft.concluida) {
        void completeOnboardingItemQuietly("REGISTER_FIRST_MEAL")
      }
      if (draft.observacaoAluno.trim()) {
        void completeOnboardingItemQuietly("SEND_FIRST_FEEDBACK")
      }
      await load()
    } catch (saveError) {
      Alert.alert(
        "Erro ao atualizar refeição",
        saveError instanceof Error ? saveError.message : "Erro inesperado",
      )
    } finally {
      setSubmittingId("")
    }
  }

  const handleFinalize = async () => {
    if (!currentCheckin) return
    setSubmittingId("finalize")
    try {
      await dietApi.finalizeCheckin(currentCheckin.id, dayNote.trim() || undefined)
      if (dayNote.trim()) {
        void completeOnboardingItemQuietly("SEND_FIRST_FEEDBACK")
      }
      await load()
    } catch (finalizeError) {
      Alert.alert(
        "Erro ao finalizar dieta",
        finalizeError instanceof Error ? finalizeError.message : "Erro inesperado",
      )
    } finally {
      setSubmittingId("")
    }
  }

  const handleGuidedDietAction = () => {
    if (!guidedSummary) return

    if (guidedSummary.primaryAction.kind === "ready_to_finalize") {
      void handleFinalize()
      return
    }

    if (guidedSummary.primaryAction.kind === "save_first") {
      Alert.alert(
        "Salve as alterações",
        "Use os botões Salvar nas refeições alteradas antes de finalizar o dia alimentar.",
      )
      return
    }

    Alert.alert(
      "Próxima refeição",
      guidedSummary.nextPendingLabel
        ? `Continue em: ${guidedSummary.nextPendingLabel}.`
        : "Continue pelas refeições pendentes.",
    )
  }

  if (loading && !plano && !currentCheckin) {
    return (
      <StatusView
        loading
        title="Carregando sua dieta"
        description="Buscando plano e check-ins do dia alimentar."
      />
    )
  }

  if (error && !plano && !currentCheckin) {
    return (
      <StatusView
        title="Não foi possível carregar a dieta"
        description={error}
        actionLabel="Tentar novamente"
        onAction={() => {
          void load()
        }}
      />
    )
  }

  if (!plano) {
    return (
      <StatusView
        title="Dieta ainda não configurada"
        description="Seu professor ainda não montou um plano alimentar nesta área."
        actionLabel="Voltar ao dashboard"
        onAction={() => onNavigate("dashboard")}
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
        eyebrow="Dieta"
        title={plano.nome}
        subtitle={`Objetivo: ${plano.objetivo.toLowerCase()}`}
      >
        <View style={styles.metricGrid}>
          <AppMetricCard
            label="Calorias"
            value={`${Math.round(plano.caloriasMeta)} kcal`}
            helper="Meta diária"
            tone="accent"
            style={styles.halfMetric}
          />
          <AppMetricCard
            label="Proteína"
            value={`${Math.round(plano.proteinasMetaG)} g`}
            helper="Meta diária"
            tone="accent"
            style={styles.halfMetric}
          />
          <AppMetricCard
            label="Carbo"
            value={`${Math.round(plano.carboidratosMetaG)} g`}
            helper="Meta diária"
            style={styles.halfMetric}
          />
          <AppMetricCard
            label="Gordura"
            value={`${Math.round(plano.gordurasMetaG)} g`}
            helper="Meta diária"
            style={styles.halfMetric}
          />
        </View>

        {currentCheckin ? (
          <AppProgressBar
            value={completion}
            label="Dia alimentar atual"
            helper={`${completedMeals}/${totalMeals} refeições concluídas`}
          />
        ) : (
          <Text style={styles.heroHint}>
            Selecione o dia alimentar para acompanhar refeições, observações e aderência.
          </Text>
        )}
      </AppCard>

      {guidedSummary ? (
        <GuidedSessionSummary
          summary={guidedSummary}
          pendingLabel="pendentes"
          unsavedLabel="não salvas"
          completedLabel="refeições concluídas"
          nextPendingFallback="Sem refeições pendentes"
          onPrimaryAction={handleGuidedDietAction}
          primaryActionLoading={submittingId === "finalize"}
        />
      ) : null}

      <AppCard title="Escolha do dia" subtitle="Use o dia em foco para reduzir atrito no check-in">
        {[...plano.dias].sort((a, b) => a.ordem - b.ordem).map((dia) => (
          <AppButton
            key={dia.id}
            title={dia.titulo}
            description={formatDayOfWeek(dia.diaSemana)}
            compact
            variant={selectedDayId === dia.id ? "primary" : "secondary"}
            onPress={() => setSelectedDayId(dia.id)}
            style={styles.fullButton}
          />
        ))}
      </AppCard>

      {selectedDay ? (
        <AppCard
          title={selectedDay.titulo}
          subtitle={`Dia da semana: ${formatDayOfWeek(selectedDay.diaSemana)}`}
        >
          {!currentCheckin ? (
            <>
              {[...selectedDay.refeicoes].sort((a, b) => a.ordem - b.ordem).map((meal) => {
                const summary = getMealSummary(meal)
                return (
                  <View key={meal.id} style={styles.mealCard}>
                    <Text style={styles.timelineDot}>●</Text>
                    <View style={styles.mealHeader}>
                      <Text style={styles.mealTitle}>{meal.nome}</Text>
                      <AppBadge label={meal.horario || "Horário livre"} variant="neutral" />
                    </View>
                    <Text style={styles.mealMeta}>
                      Itens: {meal.itens.length} • {Math.round(summary.calorias)} kcal
                    </Text>
                    <Text style={styles.mealMeta}>
                      Proteína {Math.round(summary.proteinas)} g • Carbo {Math.round(summary.carboidratos)} g
                    </Text>
                    <Text style={styles.mealMeta}>
                      Gordura {Math.round(summary.gorduras)} g • {meal.itens.length} item(ns)
                    </Text>
                    {meal.itens.length > 0 ? (
                      <View style={styles.itemList}>
                        {meal.itens.map((item) => (
                          <Text key={item.id} style={styles.itemText}>
                            {item.quantidadeGramas} g • {Math.round(item.calorias)} kcal
                          </Text>
                        ))}
                      </View>
                    ) : null}
                    {meal.observacoes ? <Text style={styles.mealMeta}>{meal.observacoes}</Text> : null}
                  </View>
                )
              })}

              <AppButton
                title="Iniciar dia alimentar"
                description="Abrir check-in e começar a registrar"
                icon={<Ionicons name="play-outline" size={18} color={colors.background} />}
                onPress={handleStart}
                loading={submittingId === "start"}
              />
            </>
          ) : (
            <>
              <AppBadge label="Dia alimentar em andamento" variant="accent" />

              {currentCheckin.refeicoes.map((meal) => {
                const draft = drafts[meal.dietaRefeicaoId]
                if (!draft) return null
                const summary = getMealSummary(meal.dietaRefeicao)
                const dirty = isMealDirty(meal, draft)
                return (
                  <View key={meal.id} style={styles.mealCard}>
                    <Text style={styles.timelineDot}>●</Text>
                    <View style={styles.mealHeader}>
                      <Text style={styles.mealTitle}>{meal.dietaRefeicao.nome}</Text>
                      <View style={styles.badgeStack}>
                        <AppBadge
                          label={draft.concluida ? "Concluída" : "Pendente"}
                          variant={draft.concluida ? "success" : "warning"}
                        />
                        {dirty ? <AppBadge label="Não salvo" variant="danger" /> : null}
                      </View>
                    </View>
                    <Text style={styles.mealMeta}>
                      Horário: {meal.dietaRefeicao.horario || "Livre"}
                    </Text>
                    <Text style={styles.mealMeta}>
                      Itens: {meal.dietaRefeicao.itens.length} • {Math.round(summary.calorias)} kcal
                    </Text>
                    <Text style={styles.mealMeta}>
                      Proteína {Math.round(summary.proteinas)} g • Carbo {Math.round(summary.carboidratos)} g • Gordura {Math.round(summary.gorduras)} g
                    </Text>
                    {meal.dietaRefeicao.itens.length > 0 ? (
                      <View style={styles.itemList}>
                        {meal.dietaRefeicao.itens.map((item) => (
                          <Text key={item.id} style={styles.itemText}>
                            {item.quantidadeGramas} g • {Math.round(item.calorias)} kcal
                          </Text>
                        ))}
                      </View>
                    ) : null}

                    <View style={styles.inlineActions}>
                      <AppButton
                        title={draft.concluida ? "Marcar pendente" : "Marcar concluída"}
                        compact
                        variant={draft.concluida ? "secondary" : "primary"}
                        onPress={() =>
                          setDrafts((current) => ({
                            ...current,
                            [meal.dietaRefeicaoId]: {
                              ...draft,
                              concluida: !draft.concluida,
                            },
                          }))
                        }
                        style={styles.inlineButton}
                      />
                      <AppButton
                        title="Salvar"
                        compact
                        onPress={() => {
                          void handleSaveMeal(meal.dietaRefeicaoId)
                        }}
                        loading={submittingId === meal.dietaRefeicaoId}
                        style={styles.inlineButton}
                      />
                    </View>

                    <AppInput
                      label="Observação da refeição"
                      value={draft.observacaoAluno}
                      onChangeText={(value) =>
                        setDrafts((current) => ({
                          ...current,
                          [meal.dietaRefeicaoId]: {
                            ...draft,
                            observacaoAluno: value,
                          },
                        }))
                      }
                      multiline
                    />
                  </View>
                )
              })}

              <AppInput
                label="Observação final do dia"
                value={dayNote}
                onChangeText={setDayNote}
                multiline
              />
              <AppButton
                title="Finalizar dia alimentar"
                description="Encerrar o registro do dia"
                icon={<Ionicons name="checkmark-circle-outline" size={18} color={colors.background} />}
                onPress={() => {
                  void handleFinalize()
                }}
                loading={submittingId === "finalize"}
              />
            </>
          )}
        </AppCard>
      ) : null}

      <AppCard title="Histórico recente" subtitle="Acompanhe aderência e status dos últimos dias">
        {checkins.length > 0 ? (
          checkins.slice(0, 6).map((checkin) => (
            <View key={checkin.id} style={styles.historyCard}>
              <View style={styles.mealHeader}>
                <Text style={styles.mealTitle}>{checkin.dietaDia.titulo}</Text>
                <AppBadge
                  label={checkin.status === "CONCLUIDO" ? "Concluído" : "Em andamento"}
                  variant={checkin.status === "CONCLUIDO" ? "success" : "warning"}
                />
              </View>
              <Text style={styles.mealMeta}>
                Refeições concluídas: {checkin.refeicoes.filter((item) => item.concluida).length}/
                {checkin.refeicoes.length}
              </Text>
              <Text style={styles.mealMeta}>{formatDateTime(checkin.iniciadoEm)}</Text>
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>Seu histórico aparecerá após os check-ins.</Text>
        )}
      </AppCard>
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
  metricGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  halfMetric: {
    width: "48%",
  },
  heroHint: {
    color: colors.textMuted,
    lineHeight: 20,
  },
  fullButton: {
    width: "100%",
  },
  mealCard: {
    backgroundColor: colors.backgroundSoft,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  timelineDot: {
    color: colors.accent,
    fontSize: 16,
    marginBottom: spacing.xs,
  },
  mealHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: spacing.xs,
  },
  mealTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900",
    lineHeight: 20,
    flex: 1,
    marginRight: spacing.sm,
  },
  mealMeta: {
    color: colors.textMuted,
    marginBottom: 6,
    lineHeight: 18,
  },
  badgeStack: {
    alignItems: "flex-end",
  },
  itemList: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: spacing.xs,
    paddingTop: spacing.xs,
  },
  itemText: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  inlineActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.xs,
  },
  inlineButton: {
    width: "48%",
  },
  historyCard: {
    backgroundColor: colors.backgroundSoft,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  emptyText: {
    color: colors.textMuted,
    lineHeight: 20,
  },
})
