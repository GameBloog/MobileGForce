import { useEffect, useState } from "react"
import {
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
import { AppButton } from "../../../shared/components/AppButton"
import { AppCard } from "../../../shared/components/AppCard"
import { StatusView } from "../../../shared/components/StatusView"
import type {
  Aluno,
  ArquivoAluno,
  HistoricoEvolucao,
  PlanoDieta,
  PlanoTreino,
  YoutubeLatestContentResponse,
} from "../../../shared/contracts/types"
import { colors } from "../../../shared/theme/tokens"
import { formatDate, isNotFoundError } from "../../../shared/utils/format"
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

const getSummaryText = (aluno: Aluno) => {
  const bits = [
    aluno.pesoKg ? `${aluno.pesoKg} kg` : null,
    aluno.alturaCm ? `${aluno.alturaCm} cm` : null,
    aluno.objetivos_atuais || null,
  ].filter(Boolean)
  return bits.length ? bits.join(" • ") : "Complete seu perfil para ver seus dados principais."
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

  if (loading && !data) {
    return (
      <StatusView
        loading
        title="Carregando seu dashboard"
        description="Buscando seus planos, histórico e conteúdo mais recente."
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

  const latestHistory = data.historico[0]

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
      <AppCard title={`Olá, ${data.aluno.user?.nome || "aluno"}`}>
        <Text style={styles.heroText}>{getSummaryText(data.aluno)}</Text>
        <View style={styles.grid}>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Treino</Text>
            <Text style={styles.metricValue}>
              {data.treino ? data.treino.dias.length : 0} dia(s)
            </Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Dieta</Text>
            <Text style={styles.metricValue}>
              {data.dieta ? data.dieta.dias.length : 0} dia(s)
            </Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Fotos</Text>
            <Text style={styles.metricValue}>{data.fotosCount}</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Arquivos</Text>
            <Text style={styles.metricValue}>{data.arquivos.length}</Text>
          </View>
        </View>
      </AppCard>

      <AppCard title="Acesso rápido" subtitle="Tudo o que você já usa no site">
        <AppButton title="Abrir perfil" variant="secondary" compact onPress={() => onNavigate("perfil")} />
        <AppButton title="Abrir treino" variant="secondary" compact onPress={() => onNavigate("treino")} />
        <AppButton title="Abrir dieta" variant="secondary" compact onPress={() => onNavigate("dieta")} />
        <AppButton title="Ver evolução" variant="secondary" compact onPress={() => onNavigate("evolucao")} />
        <AppButton title="Fotos e arquivos" variant="secondary" compact onPress={() => onNavigate("arquivos")} />
      </AppCard>

      <AppCard title="Planos ativos">
        <Text style={styles.sectionItem}>
          Treino: {data.treino ? data.treino.nome : "Ainda não configurado"}
        </Text>
        <Text style={styles.sectionItem}>
          Dieta: {data.dieta ? data.dieta.nome : "Ainda não configurada"}
        </Text>
        <Text style={styles.sectionItem}>
          Objetivo alimentar: {data.dieta ? data.dieta.objetivo : "-"}
        </Text>
      </AppCard>

      <AppCard title="Último registro de evolução">
        {latestHistory ? (
          <>
            <Text style={styles.sectionItem}>
              Data: {formatDate(latestHistory.dataRegistro)}
            </Text>
            <Text style={styles.sectionItem}>
              Peso: {latestHistory.pesoKg ? `${latestHistory.pesoKg} kg` : "-"}
            </Text>
            <Text style={styles.sectionItem}>
              % Gordura:{" "}
              {latestHistory.percentualGordura
                ? `${latestHistory.percentualGordura}%`
                : "-"}
            </Text>
            <Text style={styles.sectionItem}>
              Observações: {latestHistory.observacoes || "-"}
            </Text>
          </>
        ) : (
          <Text style={styles.emptyText}>Você ainda não possui registros de evolução.</Text>
        )}
      </AppCard>

      <AppCard title="Conteúdo da semana">
        {data.youtube.video ? (
          <>
            <Text style={styles.videoTitle}>{data.youtube.video.title}</Text>
            <Text style={styles.videoMeta}>
              {data.youtube.video.channelTitle} • {formatDate(data.youtube.video.publishedAt)}
            </Text>
            <AppButton
              title="Assistir vídeo"
              onPress={() => {
                void Linking.openURL(data.youtube.video!.watchUrl)
              }}
            />
          </>
        ) : (
          <Text style={styles.emptyText}>Nenhum vídeo recente disponível no momento.</Text>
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
  heroText: {
    color: colors.textSoft,
    lineHeight: 22,
    marginBottom: 16,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  metricCard: {
    width: "48%",
    backgroundColor: colors.backgroundSoft,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 12,
  },
  metricLabel: {
    color: colors.textMuted,
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  metricValue: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "900",
    marginTop: 8,
  },
  sectionItem: {
    color: colors.textSoft,
    marginBottom: 8,
    lineHeight: 20,
  },
  emptyText: {
    color: colors.textMuted,
    lineHeight: 20,
  },
  videoTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800",
    lineHeight: 22,
    marginBottom: 6,
  },
  videoMeta: {
    color: colors.textMuted,
    marginBottom: 12,
  },
})
