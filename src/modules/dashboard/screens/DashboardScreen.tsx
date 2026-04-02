import { useEffect, useMemo, useState } from "react"
import { Ionicons } from "@expo/vector-icons"
import {
  Image,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { alunoApi } from "../../aluno/api"
import { mediaApi } from "../../media/api"
import { progressApi } from "../../progress/api"
import { trainingApi } from "../../training/api"
import { dietApi } from "../../diet/api"
import { AppBadge } from "../../../shared/components/AppBadge"
import { AppButton } from "../../../shared/components/AppButton"
import { AppCard } from "../../../shared/components/AppCard"
import { AppMetricCard } from "../../../shared/components/AppMetricCard"
import { StatusView } from "../../../shared/components/StatusView"
import type {
  Aluno,
  ArquivoAluno,
  HistoricoEvolucao,
  PlanoDieta,
  PlanoTreino,
  YoutubeLatestContentResponse,
} from "../../../shared/contracts/types"
import { colors, radii, spacing } from "../../../shared/theme/tokens"
import { formatDate, formatDayOfWeek, isNotFoundError } from "../../../shared/utils/format"
import type { AppTab } from "../../../app/types"

interface DashboardScreenProps {
  onNavigate: (tab: AppTab) => void
}

interface DashboardData {
  aluno: Aluno
  treino: PlanoTreino | null
  dieta: PlanoDieta | null
  historico: HistoricoEvolucao[]
  youtube: YoutubeLatestContentResponse
  arquivos: ArquivoAluno[]
  fotosCount: number
}

interface UpcomingMoment {
  title: string
  helper: string
}

const getIsoDay = (date: Date) => {
  const day = date.getDay()
  return day === 0 ? 7 : day
}

const getFirstName = (name?: string | null) => {
  if (!name) return "aluno"
  return name.trim().split(/\s+/)[0] || "aluno"
}

const getSummaryText = (aluno: Aluno) => {
  const bits = [
    aluno.pesoKg ? `${aluno.pesoKg} kg` : null,
    aluno.alturaCm ? `${aluno.alturaCm} cm` : null,
    aluno.objetivos_atuais || null,
  ].filter(Boolean)
  return bits.length ? bits.join(" • ") : "Complete seu perfil para dar mais contexto ao seu acompanhamento."
}

const getRelativeLabel = (date: Date) => {
  const today = new Date()
  const compare = new Date(date)
  today.setHours(0, 0, 0, 0)
  compare.setHours(0, 0, 0, 0)
  const diffDays = Math.round((compare.getTime() - today.getTime()) / 86400000)
  if (diffDays === 0) return "Hoje"
  if (diffDays === 1) return "Amanhã"
  return formatDayOfWeek(getIsoDay(date))
}

const parseMealTime = (horario: string | null | undefined, ordem: number) => {
  if (horario) {
    const match = horario.match(/^([01]?\d|2[0-3]):([0-5]\d)$/)
    if (match) {
      return { hour: Number(match[1]), minute: Number(match[2]) }
    }
  }
  return { hour: Math.min(22, 7 + ordem * 3), minute: 0 }
}

const getNextWorkout = (plano: PlanoTreino | null): UpcomingMoment | null => {
  if (!plano?.dias?.length) return null
  const sortedDays = [...plano.dias].sort((a, b) => a.ordem - b.ordem)
  const now = new Date()

  for (let offset = 0; offset <= 14; offset += 1) {
    const candidateDate = new Date(now)
    candidateDate.setDate(now.getDate() + offset)
    const isoDay = getIsoDay(candidateDate)
    const sameWeekDay = sortedDays.find((dia) => dia.diaSemana === isoDay)
    if (sameWeekDay) {
      return {
        title: sameWeekDay.titulo,
        helper: `${getRelativeLabel(candidateDate)} • ${formatDayOfWeek(sameWeekDay.diaSemana)}`,
      }
    }
  }

  const fallback = sortedDays[0]
  return fallback
    ? {
        title: fallback.titulo,
        helper: `Próximo foco • ${formatDayOfWeek(fallback.diaSemana)}`,
      }
    : null
}

const getNextMeal = (plano: PlanoDieta | null): UpcomingMoment | null => {
  if (!plano?.dias?.length) return null
  const now = new Date()
  const sortedDays = [...plano.dias].sort((a, b) => a.ordem - b.ordem)

  for (let offset = 0; offset <= 7; offset += 1) {
    const candidateDate = new Date(now)
    candidateDate.setDate(now.getDate() + offset)
    const isoDay = getIsoDay(candidateDate)

    for (const dia of sortedDays) {
      if (dia.diaSemana && dia.diaSemana !== isoDay) continue

      const sortedMeals = [...dia.refeicoes].sort((a, b) => a.ordem - b.ordem)
      for (const refeicao of sortedMeals) {
        const time = parseMealTime(refeicao.horario, refeicao.ordem)
        const mealDate = new Date(candidateDate)
        mealDate.setHours(time.hour, time.minute, 0, 0)
        if (mealDate < now) continue

        return {
          title: refeicao.nome,
          helper: `${getRelativeLabel(candidateDate)} • ${refeicao.horario || dia.titulo}`,
        }
      }
    }
  }

  const firstDay = sortedDays[0]
  const firstMeal = firstDay?.refeicoes?.sort((a, b) => a.ordem - b.ordem)[0]
  return firstDay && firstMeal
    ? {
        title: firstMeal.nome,
        helper: `Rotina alimentar • ${firstDay.titulo}`,
      }
    : null
}

export function DashboardScreen({ onNavigate }: DashboardScreenProps) {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState("")

  const load = async (mode: "initial" | "refresh" = "initial") => {
    if (mode === "initial") {
      setLoading(true)
    } else {
      setRefreshing(true)
    }

    try {
      const aluno = await alunoApi.getMe()
      const [treino, dieta, historico, youtube, fotos, arquivos] = await Promise.all([
        trainingApi.getPlanoAtivo(aluno.id).catch((requestError) =>
          isNotFoundError(requestError) ? null : Promise.reject(requestError),
        ),
        dietApi.getPlanoAtivo(aluno.id).catch((requestError) =>
          isNotFoundError(requestError) ? null : Promise.reject(requestError),
        ),
        progressApi.listHistory(aluno.id, 5),
        alunoApi.getLatestYoutubeVideo(),
        mediaApi.listPhotos(aluno.id),
        mediaApi.listFiles(aluno.id),
      ])

      setData({
        aluno,
        treino,
        dieta,
        historico,
        youtube,
        arquivos,
        fotosCount: fotos.length,
      })
      setError("")
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Erro ao carregar dashboard")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const latestHistory = data?.historico[0]

  const nextWorkout = useMemo(() => getNextWorkout(data?.treino || null), [data?.treino])
  const nextMeal = useMemo(() => getNextMeal(data?.dieta || null), [data?.dieta])

  if (loading && !data) {
    return (
      <StatusView
        loading
        title="Carregando seu dashboard"
        description="Buscando planos, histórico e conteúdo mais recente."
      />
    )
  }

  if (error && !data) {
    return (
      <StatusView
        title="Não foi possível carregar"
        description={error}
        actionLabel="Tentar novamente"
        onAction={() => {
          void load()
        }}
      />
    )
  }

  if (!data) {
    return null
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
        eyebrow="Dashboard"
        title={`Olá, ${getFirstName(data.aluno.user?.nome)}`}
        subtitle={getSummaryText(data.aluno)}
      >
        <View style={styles.badgeRow}>
          <AppBadge
            label={data.treino ? "Treino ativo" : "Treino pendente"}
            variant={data.treino ? "success" : "warning"}
          />
          <AppBadge
            label={data.dieta ? "Dieta ativa" : "Dieta pendente"}
            variant={data.dieta ? "success" : "warning"}
          />
        </View>

        <View style={styles.metricGrid}>
          <AppMetricCard
            label="Próximo treino"
            value={nextWorkout?.title || "Sem plano"}
            helper={nextWorkout?.helper || "Seu professor ainda não configurou o treino."}
            tone="accent"
            style={styles.halfMetric}
          />
          <AppMetricCard
            label="Próxima refeição"
            value={nextMeal?.title || "Sem plano"}
            helper={nextMeal?.helper || "Seu professor ainda não configurou a dieta."}
            tone="accent"
            style={styles.halfMetric}
          />
        </View>
      </AppCard>

      <AppCard title="Visão rápida" subtitle="Um resumo do que está ativo para você hoje">
        <View style={styles.metricGrid}>
          <AppMetricCard
            label="Dias de treino"
            value={String(data.treino?.dias.length || 0)}
            helper="Dias no plano atual"
            style={styles.halfMetric}
          />
          <AppMetricCard
            label="Dias de dieta"
            value={String(data.dieta?.dias.length || 0)}
            helper="Dias no plano atual"
            style={styles.halfMetric}
          />
          <AppMetricCard
            label="Fotos"
            value={String(data.fotosCount)}
            helper="Registros de shape"
            style={styles.halfMetric}
          />
          <AppMetricCard
            label="Arquivos"
            value={String(data.arquivos.length)}
            helper="Materiais recebidos"
            style={styles.halfMetric}
          />
        </View>
      </AppCard>

      <AppCard title="Acesso rápido" subtitle="As áreas mais usadas do seu acompanhamento">
        <View style={styles.actionGrid}>
          <View style={styles.actionCell}>
            <AppButton
              title="Abrir treino"
              description="Checklist do dia e cargas"
              variant="secondary"
              align="left"
              icon={<Ionicons name="barbell-outline" size={18} color={colors.textSoft} />}
              onPress={() => onNavigate("treino")}
              style={styles.actionButton}
            />
          </View>
          <View style={styles.actionCell}>
            <AppButton
              title="Abrir dieta"
              description="Metas e refeições"
              variant="secondary"
              align="left"
              icon={<Ionicons name="restaurant-outline" size={18} color={colors.textSoft} />}
              onPress={() => onNavigate("dieta")}
              style={styles.actionButton}
            />
          </View>
          <View style={styles.actionCell}>
            <AppButton
              title="Ver evolução"
              description="Métricas e histórico"
              variant="secondary"
              align="left"
              icon={<Ionicons name="stats-chart-outline" size={18} color={colors.textSoft} />}
              onPress={() => onNavigate("evolucao")}
              style={styles.actionButton}
            />
          </View>
          <View style={styles.actionCell}>
            <AppButton
              title="Fotos e arquivos"
              description="Enviar shape e abrir materiais"
              variant="secondary"
              align="left"
              icon={<Ionicons name="images-outline" size={18} color={colors.textSoft} />}
              onPress={() => onNavigate("arquivos")}
              style={styles.actionButton}
            />
          </View>
        </View>
      </AppCard>

      <AppCard title="Seu momento" subtitle="Leitura rápida do que merece atenção">
        <View style={styles.contextCard}>
          <Text style={styles.contextLabel}>Treino ativo</Text>
          <Text style={styles.contextValue}>
            {data.treino ? data.treino.nome : "Ainda não configurado"}
          </Text>
          <Text style={styles.contextHelper}>
            {nextWorkout
              ? `Próximo foco: ${nextWorkout.title} • ${nextWorkout.helper}`
              : "Seu professor ainda não montou um plano de treino para esta área."}
          </Text>
        </View>

        <View style={styles.contextCard}>
          <Text style={styles.contextLabel}>Dieta ativa</Text>
          <Text style={styles.contextValue}>
            {data.dieta ? data.dieta.nome : "Ainda não configurada"}
          </Text>
          <Text style={styles.contextHelper}>
            {data.dieta
              ? `Objetivo: ${data.dieta.objetivo.toLowerCase()}`
              : "Seu professor ainda não montou um plano alimentar para esta área."}
          </Text>
        </View>

        <View style={styles.contextCard}>
          <Text style={styles.contextLabel}>Último registro de evolução</Text>
          <Text style={styles.contextValue}>
            {latestHistory?.pesoKg ? `${latestHistory.pesoKg} kg` : "Sem registros"}
          </Text>
          <Text style={styles.contextHelper}>
            {latestHistory
              ? `${formatDate(latestHistory.dataRegistro)} • ${latestHistory.observacoes || "Sem observações"}`
              : "Assim que houver registros, eles aparecerão aqui."}
          </Text>
        </View>
      </AppCard>

      <AppCard title="Conteúdo da semana" subtitle="O mesmo conteúdo usado no site">
        {data.youtube.video ? (
          <>
            <Image
              source={{ uri: data.youtube.video.thumbnailUrl }}
              style={styles.videoThumb}
            />
            <Text style={styles.videoTitle}>{data.youtube.video.title}</Text>
            <Text style={styles.videoMeta}>
              {data.youtube.video.channelTitle} • {formatDate(data.youtube.video.publishedAt)}
            </Text>
            <AppButton
              title="Assistir vídeo"
              description="Abrir no YouTube"
              icon={<Ionicons name="play-circle-outline" size={18} color={colors.background} />}
              onPress={() => {
                void Linking.openURL(data.youtube.video!.watchUrl)
              }}
            />
          </>
        ) : (
          <Text style={styles.emptyText}>Nenhum vídeo recente disponível no momento.</Text>
        )}
      </AppCard>

      {error ? (
        <AppCard tone="soft" title="Aviso de atualização" subtitle="Parte do conteúdo pode estar desatualizada">
          <Text style={styles.errorText}>{error}</Text>
        </AppCard>
      ) : null}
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
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: spacing.md,
  },
  metricGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  halfMetric: {
    width: "48%",
  },
  actionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  actionCell: {
    width: "48%",
  },
  actionButton: {
    minHeight: 92,
  },
  contextCard: {
    backgroundColor: colors.backgroundSoft,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  contextLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  contextValue: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
    marginTop: spacing.xs,
    lineHeight: 22,
  },
  contextHelper: {
    color: colors.textMuted,
    marginTop: 6,
    lineHeight: 19,
  },
  videoThumb: {
    width: "100%",
    height: 180,
    borderRadius: radii.md,
    backgroundColor: colors.backgroundSoft,
    marginBottom: spacing.md,
  },
  videoTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
    lineHeight: 24,
    marginBottom: spacing.xs,
  },
  videoMeta: {
    color: colors.textMuted,
    lineHeight: 19,
    marginBottom: spacing.md,
  },
  emptyText: {
    color: colors.textMuted,
    lineHeight: 20,
  },
  errorText: {
    color: colors.textMuted,
    lineHeight: 20,
  },
})
