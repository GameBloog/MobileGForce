export type GuidedSessionKind = "training" | "diet"

export type GuidedPrimaryActionKind =
  | "save_first"
  | "continue_next_pending"
  | "ready_to_finalize"

export interface GuidedSessionItem {
  id: string
  label: string
  isComplete: boolean
  isDirty: boolean
}

export interface GuidedPrimaryAction {
  kind: GuidedPrimaryActionKind
  label: string
  description: string
  targetItemLabel?: string
}

export interface GuidedSessionSummaryData {
  sessionKind: GuidedSessionKind
  title: string
  progressPercent: number
  completedCount: number
  totalCount: number
  pendingCount: number
  unsavedChangeCount: number
  nextPendingLabel?: string
  primaryAction: GuidedPrimaryAction
}

interface BuildGuidedSessionSummaryInput {
  sessionKind: GuidedSessionKind
  title: string
  items: GuidedSessionItem[]
  itemSingularLabel: string
  itemPluralLabel: string
  saveFirstLabel: string
  continueLabel: string
  finalizeLabel: string
}

const clampPercent = (value: number) => Math.max(0, Math.min(100, Math.round(value)))

export function buildGuidedSessionSummary({
  sessionKind,
  title,
  items,
  itemSingularLabel,
  itemPluralLabel,
  saveFirstLabel,
  continueLabel,
  finalizeLabel,
}: BuildGuidedSessionSummaryInput): GuidedSessionSummaryData {
  const totalCount = items.length
  const completedCount = items.filter((item) => item.isComplete).length
  const pendingItems = items.filter((item) => !item.isComplete)
  const pendingCount = pendingItems.length
  const unsavedChangeCount = items.filter((item) => item.isDirty).length
  const nextPendingLabel = pendingItems[0]?.label
  const progressPercent = totalCount === 0 ? 0 : clampPercent((completedCount / totalCount) * 100)
  const pluralItemLabel = pendingCount === 1 ? itemSingularLabel : itemPluralLabel

  let primaryAction: GuidedPrimaryAction

  if (unsavedChangeCount > 0) {
    primaryAction = {
      kind: "save_first",
      label: saveFirstLabel,
      description:
        unsavedChangeCount === 1
          ? `Salve 1 alteração antes de finalizar.`
          : `Salve ${unsavedChangeCount} alterações antes de finalizar.`,
    }
  } else if (pendingCount > 0) {
    primaryAction = {
      kind: "continue_next_pending",
      label: continueLabel,
      description: nextPendingLabel
        ? `Próximo ${itemSingularLabel}: ${nextPendingLabel}.`
        : `${pendingCount} ${pluralItemLabel} pendentes.`,
      targetItemLabel: nextPendingLabel,
    }
  } else {
    primaryAction = {
      kind: "ready_to_finalize",
      label: finalizeLabel,
      description: `Tudo concluído e salvo. Você pode finalizar a sessão.`,
    }
  }

  return {
    sessionKind,
    title,
    progressPercent,
    completedCount,
    totalCount,
    pendingCount,
    unsavedChangeCount,
    nextPendingLabel,
    primaryAction,
  }
}
