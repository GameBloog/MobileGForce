import { useEffect, useMemo, useState } from "react"
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { alunoApi } from "../../aluno/api"
import { dietApi } from "../api"
import { AppButton } from "../../../shared/components/AppButton"
import { AppCard } from "../../../shared/components/AppCard"
import { AppInput } from "../../../shared/components/AppInput"
import { StatusView } from "../../../shared/components/StatusView"
import type { DietaCheckin, PlanoDieta } from "../../../shared/contracts/types"
import type { AppTab } from "../../../app/types"
import { colors } from "../../../shared/theme/tokens"
import { formatDayOfWeek, isNotFoundError } from "../../../shared/utils/format"

interface DietScreenProps {
  onNavigate: (tab: AppTab) => void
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

export function DietScreen({ onNavigate }: DietScreenProps) {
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
        dietApi.getPlanoAtivo(aluno.id).catch((requestError) =>
          isNotFoundError(requestError) ? null : Promise.reject(requestError),
        ),
        dietApi.listCheckins(aluno.id, 20),
      ])

      const openCheckin =
        latestCheckins.find((item) => item.status === "INICIADO") || null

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
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            void load("refresh")
          }}
          tintColor={colors.primary}
        />
      }
    >
      <AppCard title={plano.nome} subtitle={`Objetivo: ${plano.objetivo}`}>
        <View style={styles.goalGrid}>
          <View style={styles.goalCard}>
            <Text style={styles.goalLabel}>Calorias</Text>
            <Text style={styles.goalValue}>{Math.round(plano.caloriasMeta)} kcal</Text>
          </View>
          <View style={styles.goalCard}>
            <Text style={styles.goalLabel}>Proteína</Text>
            <Text style={styles.goalValue}>{Math.round(plano.proteinasMetaG)} g</Text>
          </View>
          <View style={styles.goalCard}>
            <Text style={styles.goalLabel}>Carbo</Text>
            <Text style={styles.goalValue}>{Math.round(plano.carboidratosMetaG)} g</Text>
          </View>
          <View style={styles.goalCard}>
            <Text style={styles.goalLabel}>Gordura</Text>
            <Text style={styles.goalValue}>{Math.round(plano.gordurasMetaG)} g</Text>
          </View>
        </View>
      </AppCard>

      <AppCard title="Escolha do dia alimentar">
        <View style={styles.chipWrap}>
          {plano.dias.map((dia) => (
            <AppButton
              key={dia.id}
              title={`${dia.titulo} • ${formatDayOfWeek(dia.diaSemana)}`}
              compact
              variant={selectedDayId === dia.id ? "primary" : "secondary"}
              onPress={() => setSelectedDayId(dia.id)}
            />
          ))}
        </View>
      </AppCard>

      {selectedDay ? (
        <AppCard
          title={selectedDay.titulo}
          subtitle={`Dia da semana: ${formatDayOfWeek(selectedDay.diaSemana)}`}
        >
          {!currentCheckin ? (
            <>
              {selectedDay.refeicoes.map((meal) => (
                <View key={meal.id} style={styles.mealPreview}>
                  <Text style={styles.mealTitle}>{meal.nome}</Text>
                  <Text style={styles.mealMeta}>
                    Horário: {meal.horario || "Livre"} • Itens: {meal.itens.length}
                  </Text>
                </View>
              ))}
              <AppButton
                title="Iniciar dia alimentar"
                onPress={handleStart}
                loading={submittingId === "start"}
              />
            </>
          ) : (
            <>
              {currentCheckin.refeicoes.map((meal) => {
                const draft = drafts[meal.dietaRefeicaoId]
                if (!draft) return null
                return (
                  <View key={meal.id} style={styles.mealEditor}>
                    <Text style={styles.mealTitle}>{meal.dietaRefeicao.nome}</Text>
                    <Text style={styles.mealMeta}>
                      Horário: {meal.dietaRefeicao.horario || "Livre"}
                    </Text>
                    <Text style={styles.mealMeta}>
                      Itens: {meal.dietaRefeicao.itens.length}
                    </Text>
                    <AppButton
                      title={draft.concluida ? "Concluída" : "Marcar como concluída"}
                      compact
                      variant={draft.concluida ? "primary" : "secondary"}
                      onPress={() =>
                        setDrafts((current) => ({
                          ...current,
                          [meal.dietaRefeicaoId]: {
                            ...draft,
                            concluida: !draft.concluida,
                          },
                        }))
                      }
                    />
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
                    <AppButton
                      title="Salvar refeição"
                      compact
                      onPress={() => {
                        void handleSaveMeal(meal.dietaRefeicaoId)
                      }}
                      loading={submittingId === meal.dietaRefeicaoId}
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
                onPress={() => {
                  void handleFinalize()
                }}
                loading={submittingId === "finalize"}
              />
            </>
          )}
        </AppCard>
      ) : null}

      <AppCard title="Histórico recente">
        {checkins.length > 0 ? (
          checkins.slice(0, 6).map((checkin) => (
            <View key={checkin.id} style={styles.historyItem}>
              <Text style={styles.mealTitle}>{checkin.dietaDia.titulo}</Text>
              <Text style={styles.mealMeta}>Status: {checkin.status}</Text>
              <Text style={styles.mealMeta}>
                Refeições: {checkin.refeicoes.filter((item) => item.concluida).length}/
                {checkin.refeicoes.length}
              </Text>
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
    padding: 16,
    paddingBottom: 36,
  },
  goalGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  goalCard: {
    width: "48%",
    backgroundColor: colors.backgroundSoft,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 12,
  },
  goalLabel: {
    color: colors.textMuted,
    fontSize: 12,
    textTransform: "uppercase",
  },
  goalValue: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "900",
    marginTop: 8,
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  mealPreview: {
    backgroundColor: colors.backgroundSoft,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 12,
  },
  mealEditor: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 14,
    marginTop: 14,
  },
  mealTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 4,
  },
  mealMeta: {
    color: colors.textMuted,
    marginBottom: 6,
    lineHeight: 18,
  },
  historyItem: {
    marginBottom: 12,
  },
  emptyText: {
    color: colors.textMuted,
  },
})
