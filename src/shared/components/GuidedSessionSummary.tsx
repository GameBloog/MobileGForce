import { StyleSheet, Text, View } from "react-native"
import { AppBadge } from "./AppBadge"
import { AppButton } from "./AppButton"
import { AppCard } from "./AppCard"
import { AppProgressBar } from "./AppProgressBar"
import { colors, radii, spacing } from "../theme/tokens"
import type { GuidedSessionSummaryData } from "../utils/guidedSession"

interface GuidedSessionSummaryProps {
  summary: GuidedSessionSummaryData
  pendingLabel: string
  unsavedLabel: string
  completedLabel: string
  nextPendingFallback: string
  onPrimaryAction: () => void
  primaryActionLoading?: boolean
}

const getActionVariant = (kind: GuidedSessionSummaryData["primaryAction"]["kind"]) => {
  switch (kind) {
    case "save_first":
      return "secondary"
    case "ready_to_finalize":
      return "primary"
    default:
      return "ghost"
  }
}

const getUnsavedVariant = (count: number) => (count > 0 ? "danger" : "success")

export function GuidedSessionSummary({
  summary,
  pendingLabel,
  unsavedLabel,
  completedLabel,
  nextPendingFallback,
  onPrimaryAction,
  primaryActionLoading = false,
}: GuidedSessionSummaryProps) {
  const nextPending = summary.nextPendingLabel || nextPendingFallback

  return (
    <AppCard
      tone="soft"
      eyebrow="Sessão guiada"
      title={summary.title}
      subtitle={summary.primaryAction.description}
    >
      <AppProgressBar
        value={summary.progressPercent}
        label="Progresso"
        helper={`${summary.completedCount}/${summary.totalCount} ${completedLabel}`}
      />

      <View style={styles.badgeRow}>
        <AppBadge label={`${summary.pendingCount} ${pendingLabel}`} variant="warning" />
        <AppBadge
          label={`${summary.unsavedChangeCount} ${unsavedLabel}`}
          variant={getUnsavedVariant(summary.unsavedChangeCount)}
        />
      </View>

      <View style={styles.nextPanel}>
        <Text style={styles.nextLabel}>Próximo pendente</Text>
        <Text style={styles.nextValue}>{nextPending}</Text>
      </View>

      <AppButton
        title={summary.primaryAction.label}
        description={summary.primaryAction.description}
        variant={getActionVariant(summary.primaryAction.kind)}
        align="left"
        onPress={onPrimaryAction}
        loading={primaryActionLoading}
      />
    </AppCard>
  )
}

const styles = StyleSheet.create({
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  nextPanel: {
    backgroundColor: colors.backgroundSoft,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    marginTop: spacing.md,
    marginBottom: spacing.md,
    padding: spacing.md,
  },
  nextLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 4,
    textTransform: "uppercase",
  },
  nextValue: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900",
    lineHeight: 22,
  },
})
