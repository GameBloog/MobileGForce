import { useEffect, useMemo, useState } from "react"
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native"
import { alunoApi } from "../../aluno/api"
import { progressApi } from "../api"
import { AppButton } from "../../../shared/components/AppButton"
import { AppCard } from "../../../shared/components/AppCard"
import { AppMetricCard } from "../../../shared/components/AppMetricCard"
import { StatusView } from "../../../shared/components/StatusView"
import type {
  HistoricoEvolucao,
  MetricaEvolucao,
} from "../../../shared/contracts/types"
import type { AppTab } from "../../../app/types"
import { colors, radii, spacing } from "../../../shared/theme/tokens"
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

const formatDeltaValue = (metric: MetricaEvolucao, delta: number | null) => {
  if (delta === null) return "-"
  const prefix = delta > 0 ? "+" : ""
  if (metric === "pesoKg" || metric === "massaMuscularKg") {
    return `${prefix}${delta.toFixed(1)} kg`
  }
  if (metric === "percentualGordura") {
    return `${prefix}${delta.toFixed(1)}%`
  }
  return `${prefix}${delta.toFixed(1)} cm`
}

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

  const filteredHistory = useMemo(
    () =>
      history.filter(
        (item) => item[selectedMetric] !== null && item[selectedMetric] !== undefined,
      ),
    [history, selectedMetric],
  )

  const latest = filteredHistory[0]
  const oldest = filteredHistory[filteredHistory.length - 1]
  const latestValue = latest?.[selectedMetric]
  const oldestValue = oldest?.[selectedMetric]
  const delta =
    typeof latestValue === "number" && typeof oldestValue === "number"
      ? latestValue - oldestValue
      : null

  const chartData = useMemo(() => {
    const points = filteredHistory
      .slice(0, 6)
      .map((item) => ({
        id: item.id,
        label: formatDate(item.dataRegistro).slice(0, 5),
        value: Number(item[selectedMetric]),
      }))
      .reverse()

    const numericValues = points.map((point) => point.value)
    const min = numericValues.length ? Math.min(...numericValues) : 0
    const max = numericValues.length ? Math.max(...numericValues) : 0

    return points.map((point) => ({
      ...point,
      height:
        max === min
          ? 56
          : 28 + ((point.value - min) / (max - min)) * 64,
    }))
  }, [filteredHistory, selectedMetric])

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
          tintColor={colors.accent}
        />
      }
    >
      <AppCard
        tone="accent"
        eyebrow="Evolução"
        title={getMetricLabel(selectedMetric)}
        subtitle="Selecione a métrica e acompanhe tendência, variação e histórico."
      >
        <View style={styles.metricChipWrap}>
          {metrics.map((metric) => (
            <View key={metric} style={styles.metricChip}>
              <AppButton
                title={getMetricLabel(metric)}
                compact
                variant={selectedMetric === metric ? "primary" : "secondary"}
                onPress={() => setSelectedMetric(metric)}
                style={styles.metricChipButton}
              />
            </View>
          ))}
        </View>
      </AppCard>

      <AppCard title="Comparativo" subtitle="Leitura rápida da métrica em foco">
        <View style={styles.metricGrid}>
          <AppMetricCard
            label="Último valor"
            value={formatMetricValue(
              selectedMetric,
              latestValue as number | null | undefined,
            )}
            helper={latest ? formatDate(latest.dataRegistro) : "Sem data"}
            tone="accent"
            style={styles.halfMetric}
          />
          <AppMetricCard
            label="Primeiro valor"
            value={formatMetricValue(
              selectedMetric,
              oldestValue as number | null | undefined,
            )}
            helper={oldest ? formatDate(oldest.dataRegistro) : "Sem data"}
            style={styles.halfMetric}
          />
          <AppMetricCard
            label="Variação"
            value={formatDeltaValue(selectedMetric, delta)}
            helper={`${filteredHistory.length} registro(s) com essa métrica`}
            style={styles.fullMetric}
          />
        </View>
      </AppCard>

      <AppCard title="Tendência recente" subtitle="Os últimos registros da métrica em foco">
        {chartData.length > 0 ? (
          <View style={styles.chartWrap}>
            {chartData.map((point) => (
              <View key={point.id} style={styles.chartColumn}>
                <Text style={styles.chartValue}>
                  {Number.isInteger(point.value) ? point.value : point.value.toFixed(1)}
                </Text>
                <View style={[styles.chartBar, { height: point.height }]} />
                <Text style={styles.chartLabel}>{point.label}</Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.emptyText}>Não há pontos suficientes para mostrar tendência.</Text>
        )}
      </AppCard>

      <AppCard title="Histórico completo" subtitle="Do registro mais recente ao mais antigo">
        {filteredHistory.map((item, index) => (
          <View
            key={item.id}
            style={[styles.historyItem, index === 0 && styles.historyItemHighlight]}
          >
            <Text style={styles.historyDate}>{formatDate(item.dataRegistro)}</Text>
            <Text style={styles.historyValue}>
              {formatMetricValue(
                selectedMetric,
                item[selectedMetric] as number | null | undefined,
              )}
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
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  metricChipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  metricChip: {
    width: "48%",
  },
  metricChipButton: {
    minHeight: 44,
  },
  metricGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  halfMetric: {
    width: "48%",
  },
  fullMetric: {
    width: "100%",
  },
  chartWrap: {
    minHeight: 160,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingTop: spacing.md,
  },
  chartColumn: {
    flex: 1,
    alignItems: "center",
    marginHorizontal: 4,
  },
  chartValue: {
    color: colors.textSoft,
    fontSize: 11,
    marginBottom: spacing.xs,
  },
  chartBar: {
    width: "100%",
    maxWidth: 28,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
    marginBottom: spacing.xs,
  },
  chartLabel: {
    color: colors.textMuted,
    fontSize: 11,
  },
  historyItem: {
    backgroundColor: colors.backgroundSoft,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  historyItemHighlight: {
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceAccent,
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
  emptyText: {
    color: colors.textMuted,
    lineHeight: 20,
  },
})
