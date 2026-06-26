import { useEffect, useMemo, useState } from "react"
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { Ionicons } from "@expo/vector-icons"
import { alunoApi } from "../../aluno/api"
import { trainingApi } from "../api"
import { completeOnboardingItemQuietly } from "../../onboarding/api"
import { AppBadge } from "../../../shared/components/AppBadge"
import { AppButton } from "../../../shared/components/AppButton"
import { AppCard } from "../../../shared/components/AppCard"
import { GuidedSessionSummary } from "../../../shared/components/GuidedSessionSummary"
import { AppInput } from "../../../shared/components/AppInput"
import { AppMetricCard } from "../../../shared/components/AppMetricCard"
import { AppProgressBar } from "../../../shared/components/AppProgressBar"
import { StatusView } from "../../../shared/components/StatusView"
import type {
  PlanoTreino,
  ProgressSerieTreino,
  TimelineEventoTreino,
  TreinoCheckin,
} from "../../../shared/contracts/types"
import type { AppTab, ScreenScrollHandler } from "../../../app/types"
import { colors, radii, spacing } from "../../../shared/theme/tokens"
import {
  formatDate,
  formatDateTime,
  formatDayOfWeek,
  parseOptionalNumber,
} from "../../../shared/utils/format"
import { buildGuidedSessionSummary } from "../../../shared/utils/guidedSession"
import { openExternalUrl } from "../../../shared/utils/openExternalUrl"

interface TrainingScreenProps {
  onNavigate: (tab: AppTab) => void
  onScroll?: ScreenScrollHandler
}

interface ExerciseDraft {
  concluido: boolean
  cargaReal: string
  repeticoesReal: string
  comentarioAluno: string
}

function buildDrafts(checkin: TreinoCheckin) {
  return checkin.exercicios.reduce<Record<string, ExerciseDraft>>((acc, exercise) => {
    acc[exercise.treinoDiaExercicioId] = {
      concluido: exercise.concluido,
      cargaReal:
        exercise.cargaReal === null || exercise.cargaReal === undefined
          ? ""
          : String(exercise.cargaReal),
      repeticoesReal: exercise.repeticoesReal || "",
      comentarioAluno: exercise.comentarioAluno || "",
    }
    return acc
  }, {})
}

const getDraftCompletion = (
  checkin: TreinoCheckin | null,
  drafts: Record<string, ExerciseDraft>,
) => {
  if (!checkin || checkin.exercicios.length === 0) return 0
  const done = checkin.exercicios.filter(
    (exercise) => drafts[exercise.treinoDiaExercicioId]?.concluido,
  ).length
  return Math.round((done / checkin.exercicios.length) * 100)
}

const isDraftDirty = (
  exercise: TreinoCheckin["exercicios"][number],
  draft: ExerciseDraft,
) =>
  exercise.concluido !== draft.concluido ||
  String(exercise.cargaReal ?? "") !== draft.cargaReal.trim() ||
  (exercise.repeticoesReal || "") !== draft.repeticoesReal.trim() ||
  (exercise.comentarioAluno || "") !== draft.comentarioAluno.trim()

const exerciseMediaUrls = (exercise: TreinoCheckin["exercicios"][number]["exercicio"]) =>
  [
    { label: "Execução", url: exercise.executionGifUrl },
    { label: "Aparelho", url: exercise.equipmentImageUrl },
  ].filter((item): item is { label: string; url: string } => Boolean(item.url))

const getTimelineBadge = (
  event: TimelineEventoTreino,
): { label: string; variant: "neutral" | "accent" | "success" | "warning" | "danger" } => {
  switch (event.tipo) {
    case "TREINO_INICIADO":
      return { label: "Iniciado", variant: "warning" }
    case "EXERCICIO_CONCLUIDO":
      return { label: "Exercício", variant: "success" }
    case "TREINO_FINALIZADO":
      return { label: "Finalizado", variant: "success" }
    case "COMENTARIO_PROFESSOR":
      return { label: "Professor", variant: "accent" }
    default:
      return { label: "Evento", variant: "neutral" }
  }
}

export function TrainingScreen({ onNavigate, onScroll }: TrainingScreenProps) {
  const [plano, setPlano] = useState<PlanoTreino | null>(null)
  const [checkins, setCheckins] = useState<TreinoCheckin[]>([])
  const [timeline, setTimeline] = useState<TimelineEventoTreino[]>([])
  const [progress, setProgress] = useState<ProgressSerieTreino[]>([])
  const [selectedDayId, setSelectedDayId] = useState("")
  const [currentCheckin, setCurrentCheckin] = useState<TreinoCheckin | null>(null)
  const [drafts, setDrafts] = useState<Record<string, ExerciseDraft>>({})
  const [dayComment, setDayComment] = useState("")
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
      const [planoAtivo, latestCheckins, latestTimeline, latestProgress] = await Promise.all([
        trainingApi.getPlanoAtivo(aluno.id),
        trainingApi.listCheckins(aluno.id, 20),
        trainingApi.listTimeline(aluno.id, 20),
        trainingApi.listProgress(aluno.id),
      ])

      const openCheckin = latestCheckins.find((item) => item.status === "INICIADO") || null

      setPlano(planoAtivo)
      setCheckins(latestCheckins)
      setTimeline(latestTimeline)
      setProgress(latestProgress)
      setCurrentCheckin(openCheckin)
      setError("")

      if (openCheckin) {
        setSelectedDayId(openCheckin.treinoDiaId)
        setDrafts(buildDrafts(openCheckin))
        setDayComment(openCheckin.comentarioAluno || "")
      } else if (planoAtivo?.dias?.length) {
        setSelectedDayId((current) => current || planoAtivo.dias[0].id)
        setDrafts({})
        setDayComment("")
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Erro ao carregar treino")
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
      return currentCheckin.treinoDia
    }
    return plano?.dias.find((dia) => dia.id === selectedDayId) || null
  }, [currentCheckin, plano, selectedDayId])

  const completion = useMemo(
    () => getDraftCompletion(currentCheckin, drafts),
    [currentCheckin, drafts],
  )
  const completedExercises =
    currentCheckin?.exercicios.filter(
      (item) => drafts[item.treinoDiaExercicioId]?.concluido,
    ).length || 0
  const totalExercises = currentCheckin?.exercicios.length || selectedDay?.exercicios.length || 0

  const guidedSummary = useMemo(() => {
    if (!currentCheckin) return null

    return buildGuidedSessionSummary({
      sessionKind: "training",
      title: currentCheckin.treinoDia.titulo,
      itemSingularLabel: "exercício",
      itemPluralLabel: "exercícios",
      saveFirstLabel: "Salvar alterações",
      continueLabel: "Continuar treino",
      finalizeLabel: "Finalizar treino",
      items: currentCheckin.exercicios.map((exercise) => {
        const draft = drafts[exercise.treinoDiaExercicioId]
        return {
          id: exercise.treinoDiaExercicioId,
          label: exercise.exercicio.nome,
          isComplete: Boolean(draft?.concluido),
          isDirty: draft ? isDraftDirty(exercise, draft) : false,
        }
      }),
    })
  }, [currentCheckin, drafts])

  const handleStart = async () => {
    if (!selectedDayId) {
      Alert.alert("Selecione um dia", "Escolha um dia de treino antes de iniciar.")
      return
    }

    setSubmittingId("start")
    try {
      await trainingApi.startCheckin(selectedDayId)
      await load()
    } catch (startError) {
      Alert.alert(
        "Erro ao iniciar treino",
        startError instanceof Error ? startError.message : "Erro inesperado",
      )
    } finally {
      setSubmittingId("")
    }
  }

  const handleSaveExercise = async (treinoDiaExercicioId: string) => {
    if (!currentCheckin) return
    const draft = drafts[treinoDiaExercicioId]
    if (!draft) return

    setSubmittingId(treinoDiaExercicioId)
    try {
      await trainingApi.updateExercicio(currentCheckin.id, treinoDiaExercicioId, {
        concluido: draft.concluido,
        cargaReal: parseOptionalNumber(draft.cargaReal),
        repeticoesReal: draft.repeticoesReal.trim() || undefined,
        comentarioAluno: draft.comentarioAluno.trim() || undefined,
      })
      if (draft.concluido) {
        void completeOnboardingItemQuietly("COMPLETE_FIRST_EXERCISE")
      }
      if (draft.comentarioAluno.trim()) {
        void completeOnboardingItemQuietly("SEND_FIRST_FEEDBACK")
      }
      await load()
    } catch (saveError) {
      Alert.alert(
        "Erro ao atualizar exercício",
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
      await trainingApi.finalizeCheckin(currentCheckin.id, dayComment.trim() || undefined)
      setCurrentCheckin(null)
      setDrafts({})
      setDayComment("")
      void load("refresh")
    } catch (finalizeError) {
      Alert.alert(
        "Erro ao finalizar treino",
        finalizeError instanceof Error ? finalizeError.message : "Erro inesperado",
      )
    } finally {
      setSubmittingId("")
    }
  }

  const handleGuidedTrainingAction = () => {
    if (!guidedSummary) return

    if (guidedSummary.primaryAction.kind === "ready_to_finalize") {
      void handleFinalize()
      return
    }

    if (guidedSummary.primaryAction.kind === "save_first") {
      Alert.alert(
        "Salve as alterações",
        "Use os botões Salvar nos exercícios alterados antes de finalizar o treino.",
      )
      return
    }

    Alert.alert(
      "Próximo exercício",
      guidedSummary.nextPendingLabel
        ? `Continue em: ${guidedSummary.nextPendingLabel}.`
        : "Continue pelos exercícios pendentes.",
    )
  }

  if (loading && !plano && !currentCheckin) {
    return (
      <StatusView
        loading
        title="Carregando seu treino"
        description="Buscando plano, check-ins e progresso."
      />
    )
  }

  if (error && !plano && !currentCheckin) {
    return (
      <StatusView
        title="Não foi possível carregar o treino"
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
        title="Treino ainda não configurado"
        description="Seu professor ainda não montou um plano de treino nesta área."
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
        eyebrow="Treino"
        title={plano.nome}
        subtitle={
          currentCheckin
            ? `Sessão em andamento: ${currentCheckin.treinoDia.titulo}`
            : "Seu treino ativo com foco em ação, progresso e registro."
        }
      >
        <View style={styles.metricGrid}>
          <AppMetricCard
            label="Dias"
            value={String(plano.dias.length)}
            helper="Dias disponíveis no plano"
            tone="accent"
            style={styles.halfMetric}
          />
          <AppMetricCard
            label="Check-ins"
            value={String(checkins.length)}
            helper="Sessões registradas"
            tone="accent"
            style={styles.halfMetric}
          />
        </View>

        {currentCheckin ? (
          <AppProgressBar
            value={completion}
            label="Sessão atual"
            helper={`${completedExercises}/${totalExercises} exercícios concluídos`}
          />
        ) : (
          <Text style={styles.heroHint}>
            Escolha o dia em foco para iniciar o treino com menos atrito e mais clareza.
          </Text>
        )}
      </AppCard>

      {guidedSummary ? (
        <GuidedSessionSummary
          summary={guidedSummary}
          pendingLabel="pendentes"
          unsavedLabel="não salvos"
          completedLabel="exercícios concluídos"
          nextPendingFallback="Sem exercícios pendentes"
          onPrimaryAction={handleGuidedTrainingAction}
          primaryActionLoading={submittingId === "finalize"}
        />
      ) : null}

      <AppCard title="Escolha do dia" subtitle="O app destaca o dia que você vai executar agora">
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
              {selectedDay.metodo || selectedDay.observacoes ? (
                <View style={styles.notePanel}>
                  {selectedDay.metodo ? (
                    <Text style={styles.noteText}>Método: {selectedDay.metodo}</Text>
                  ) : null}
                  {selectedDay.observacoes ? (
                    <Text style={styles.noteText}>{selectedDay.observacoes}</Text>
                  ) : null}
                </View>
              ) : null}

              {selectedDay.exercicios.map((exercise) => (
                <View key={exercise.id} style={styles.exerciseCard}>
                  <View style={styles.exerciseHeader}>
                    <Text style={styles.exerciseTitle}>{exercise.exercicio.nome}</Text>
                    <AppBadge label={exercise.exercicio.grupamentoMuscular} variant="neutral" />
                  </View>
                  <Text style={styles.exerciseMeta}>
                    Planejado: {exercise.series || "-"} séries • {exercise.repeticoes || "-"} reps
                  </Text>
                  <Text style={styles.exerciseMeta}>
                    Carga sugerida:{" "}
                    {exercise.cargaSugerida ? `${exercise.cargaSugerida} kg` : "-"}
                  </Text>
                  {exercise.metodo || exercise.observacoes ? (
                    <Text style={styles.exerciseMeta}>
                      {exercise.metodo || exercise.observacoes}
                    </Text>
                  ) : null}
                  {exerciseMediaUrls(exercise.exercicio).length > 0 ? (
                    <View style={styles.mediaActions}>
                      {exerciseMediaUrls(exercise.exercicio).map((media) => (
                        <AppButton
                          key={media.url}
                          title={media.label}
                          compact
                          variant="ghost"
                          onPress={() => {
                            openExternalUrl(media.url)
                          }}
                          style={styles.mediaButton}
                        />
                      ))}
                    </View>
                  ) : null}
                </View>
              ))}

              <AppButton
                title="Iniciar treino"
                description="Abrir sessão e começar a registrar"
                icon={<Ionicons name="play-outline" size={18} color={colors.background} />}
                onPress={handleStart}
                loading={submittingId === "start"}
              />
            </>
          ) : (
            <>
              <AppBadge label="Treino em andamento" variant="accent" />

              {currentCheckin.exercicios.map((exercise) => {
                const draft = drafts[exercise.treinoDiaExercicioId]
                if (!draft) return null
                const dirty = isDraftDirty(exercise, draft)
                const media = exerciseMediaUrls(exercise.exercicio)
                return (
                  <View key={exercise.id} style={styles.exerciseCard}>
                    <View style={styles.exerciseHeader}>
                      <Text style={styles.exerciseTitle}>{exercise.exercicio.nome}</Text>
                      <View style={styles.badgeStack}>
                        <AppBadge
                          label={draft.concluido ? "Concluído" : "Pendente"}
                          variant={draft.concluido ? "success" : "warning"}
                        />
                        {dirty ? <AppBadge label="Não salvo" variant="danger" /> : null}
                      </View>
                    </View>

                    <Text style={styles.exerciseMeta}>
                      Planejado: {exercise.treinoDiaExercicio.series || "-"} séries •{" "}
                      {exercise.treinoDiaExercicio.repeticoes || "-"} reps
                    </Text>
                    <Text style={styles.exerciseMeta}>
                      Grupamento: {exercise.exercicio.grupamentoMuscular}
                    </Text>
                    {media.length > 0 ? (
                      <View style={styles.mediaActions}>
                        {media.map((item) => (
                          <AppButton
                            key={item.url}
                            title={item.label}
                            compact
                            variant="ghost"
                            onPress={() => {
                              openExternalUrl(item.url)
                            }}
                            style={styles.mediaButton}
                          />
                        ))}
                      </View>
                    ) : null}

                    <View style={styles.inlineActions}>
                      <AppButton
                        title={draft.concluido ? "Marcar pendente" : "Marcar concluído"}
                        compact
                        variant={draft.concluido ? "secondary" : "primary"}
                        onPress={() =>
                          setDrafts((current) => ({
                            ...current,
                            [exercise.treinoDiaExercicioId]: {
                              ...draft,
                              concluido: !draft.concluido,
                            },
                          }))
                        }
                        style={styles.inlineButton}
                      />
                      <AppButton
                        title="Salvar"
                        compact
                        onPress={() => {
                          void handleSaveExercise(exercise.treinoDiaExercicioId)
                        }}
                        loading={submittingId === exercise.treinoDiaExercicioId}
                        style={styles.inlineButton}
                      />
                    </View>

                    <AppInput
                      label="Carga real (kg)"
                      keyboardType="numeric"
                      value={draft.cargaReal}
                      onChangeText={(value) =>
                        setDrafts((current) => ({
                          ...current,
                          [exercise.treinoDiaExercicioId]: {
                            ...draft,
                            cargaReal: value,
                          },
                        }))
                      }
                    />
                    <AppInput
                      label="Repetições realizadas"
                      value={draft.repeticoesReal}
                      onChangeText={(value) =>
                        setDrafts((current) => ({
                          ...current,
                          [exercise.treinoDiaExercicioId]: {
                            ...draft,
                            repeticoesReal: value,
                          },
                        }))
                      }
                    />
                    <AppInput
                      label="Comentário do aluno"
                      value={draft.comentarioAluno}
                      onChangeText={(value) =>
                        setDrafts((current) => ({
                          ...current,
                          [exercise.treinoDiaExercicioId]: {
                            ...draft,
                            comentarioAluno: value,
                          },
                        }))
                      }
                      multiline
                    />
                  </View>
                )
              })}

              <AppInput
                label="Comentário final do treino"
                value={dayComment}
                onChangeText={setDayComment}
                multiline
              />
              <AppButton
                title="Finalizar treino"
                description="Encerrar a sessão atual"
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

      <AppCard title="Linha do tempo recente" subtitle="Eventos mais recentes do seu treino">
        {timeline.length > 0 ? (
          timeline.slice(0, 6).map((item) => {
            const badge = getTimelineBadge(item)
            return (
              <View key={item.id} style={styles.timelineItem}>
                <AppBadge label={badge.label} variant={badge.variant} />
                <Text style={styles.timelineTitle}>{item.treinoDiaTitulo}</Text>
                <Text style={styles.timelineMeta}>{item.descricao}</Text>
                <Text style={styles.timelineMeta}>{formatDateTime(item.dataHora)}</Text>
              </View>
            )
          })
        ) : (
          <Text style={styles.emptyText}>Sem eventos recentes de treino.</Text>
        )}
      </AppCard>

      <AppCard title="Carga e consistência" subtitle="Os exercícios com histórico mais recente">
        {progress.length > 0 ? (
          progress.slice(0, 4).map((serie) => {
            const latestPoint = [...serie.pontos].sort(
              (a, b) => new Date(b.data).getTime() - new Date(a.data).getTime(),
            )[0]
            return (
              <View key={serie.exercicioId} style={styles.progressItem}>
                <View style={styles.exerciseHeader}>
                  <Text style={styles.exerciseTitle}>{serie.exercicioNome}</Text>
                  <AppBadge label={serie.grupamentoMuscular} variant="neutral" />
                </View>
                <Text style={styles.exerciseMeta}>
                  Último registro:{" "}
                  {latestPoint
                    ? `${latestPoint.cargaReal ?? "-"} kg • ${formatDate(latestPoint.data)}`
                    : "-"}
                </Text>
                <Text style={styles.exerciseMeta}>
                  Histórico: {serie.pontos.length} ponto(s) registrado(s)
                </Text>
              </View>
            )
          })
        ) : (
          <Text style={styles.emptyText}>O progresso aparecerá após seus check-ins.</Text>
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
  notePanel: {
    backgroundColor: colors.backgroundSoft,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  noteText: {
    color: colors.textSoft,
    lineHeight: 20,
    marginBottom: 4,
  },
  exerciseCard: {
    backgroundColor: colors.backgroundSoft,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  exerciseHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: spacing.xs,
  },
  exerciseTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900",
    lineHeight: 20,
    flex: 1,
    marginRight: spacing.sm,
  },
  exerciseMeta: {
    color: colors.textMuted,
    marginBottom: 6,
    lineHeight: 18,
  },
  badgeStack: {
    alignItems: "flex-end",
  },
  inlineActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.xs,
  },
  inlineButton: {
    width: "48%",
  },
  mediaActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginTop: spacing.xs,
  },
  mediaButton: {
    width: "48%",
  },
  timelineItem: {
    backgroundColor: colors.backgroundSoft,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  timelineTitle: {
    color: colors.text,
    fontWeight: "900",
    marginTop: spacing.sm,
    marginBottom: 4,
  },
  timelineMeta: {
    color: colors.textMuted,
    lineHeight: 18,
  },
  progressItem: {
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
