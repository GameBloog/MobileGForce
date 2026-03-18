import { useEffect, useMemo, useState } from "react"
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { alunoApi } from "../../aluno/api"
import { progressApi } from "../api"
import { AppButton } from "../../../shared/components/AppButton"
import { AppCard } from "../../../shared/components/AppCard"
import { StatusView } from "../../../shared/components/StatusView"
import type {
  HistoricoEvolucao,
  MetricaEvolucao,
} from "../../../shared/contracts/types"
import type { AppTab } from "../../../app/types"
import { colors } from "../../../shared/theme/tokens"
import {
  formatDate,
  formatMetricValue,
  getMetricLabel,
} from "../../../shared/utils/format"

interface ProgressScreenProps {
  onNavigate: (tab: AppTab) => void
}

const metrics: MetricaEvolucao[] = [
  "pesoKg",
  "percentualGordura",
  "massaMuscularKg",
  "cinturaCm",
  "quadrilCm",
  "pescocoCm",
]

export function ProgressScreen({ onNavigate }: ProgressScreenProps) {
  const [history, setHistory] = useState<HistoricoEvolucao[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState("")
  const [selectedMetric, setSelectedMetric] = useState<MetricaEvolucao>("pesoKg")

  const load = async (mode: "initial" | "refresh" = "initial") => {
    if (mode === "initial") {
      setLoading(true)
    } else {
      setRefreshing(true)
    }

    try {
      const aluno = await alunoApi.getMe()
      const response = await progressApi.listHistory(aluno.id, 30)
      setHistory(response)
      setError("")
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Erro ao carregar evolução")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const latest = history[0]
  const oldest = history[history.length - 1]
  const latestValue = latest?.[selectedMetric]
  const oldestValue = oldest?.[selectedMetric]
  const delta =
    typeof latestValue === "number" && typeof oldestValue === "number"
      ? latestValue - oldestValue
      : null

  const filteredHistory = useMemo(
    () =>
      history.filter(
        (item) => item[selectedMetric] !== null && item[selectedMetric] !== undefined,
      ),
    [history, selectedMetric],
  )

  if (loading && history.length === 0) {
    return (
      <StatusView
        loading
        title="Carregando evolução"
        description="Buscando seus registros e métricas mais recentes."
      />
    )
  }

  if (error && history.length === 0) {
    return (
      <StatusView
        title="Não foi possível carregar a evolução"
        description={error}
        actionLabel="Tentar novamente"
        onAction={() => {
          void load()
        }}
      />
    )
  }

  if (history.length === 0) {
    return (
      <StatusView
        title="Você ainda não possui evolução"
        description="Assim que houver registros, eles aparecerão aqui."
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
      <AppCard title="Métrica em foco" subtitle="Selecione a métrica para acompanhar">
        <View style={styles.chipWrap}>
          {metrics.map((metric) => (
            <AppButton
              key={metric}
              title={getMetricLabel(metric)}
              compact
              variant={selectedMetric === metric ? "primary" : "secondary"}
              onPress={() => setSelectedMetric(metric)}
            />
          ))}
        </View>
      </AppCard>

      <AppCard title={getMetricLabel(selectedMetric)}>
        <Text style={styles.summaryLine}>
          Último valor: {formatMetricValue(selectedMetric, latestValue as number | null | undefined)}
        </Text>
        <Text style={styles.summaryLine}>
          Primeiro valor: {formatMetricValue(selectedMetric, oldestValue as number | null | undefined)}
        </Text>
        <Text style={styles.summaryLine}>
          Variação: {delta === null ? "-" : `${delta > 0 ? "+" : ""}${delta.toFixed(1)}`}
        </Text>
      </AppCard>

      <AppCard title="Histórico completo">
        {filteredHistory.map((item) => (
          <View key={item.id} style={styles.historyItem}>
            <Text style={styles.historyDate}>{formatDate(item.dataRegistro)}</Text>
            <Text style={styles.historyValue}>
              {formatMetricValue(selectedMetric, item[selectedMetric] as number | null | undefined)}
            </Text>
            <Text style={styles.historyNotes}>{item.observacoes || "Sem observações."}</Text>
          </View>
        ))}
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
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  summaryLine: {
    color: colors.textSoft,
    marginBottom: 8,
  },
  historyItem: {
    backgroundColor: colors.backgroundSoft,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 12,
  },
  historyDate: {
    color: colors.textMuted,
    marginBottom: 4,
  },
  historyValue: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
    marginBottom: 6,
  },
  historyNotes: {
    color: colors.textSoft,
    lineHeight: 20,
  },
})
