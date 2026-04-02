import { StyleSheet, Text, View } from "react-native"
import { colors, radii, spacing } from "../theme/tokens"

interface AppProgressBarProps {
  value: number
  label?: string
  helper?: string
}

const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)))

export function AppProgressBar({
  value,
  label,
  helper,
}: AppProgressBarProps) {
  const safeValue = clamp(value)

  return (
    <View style={styles.wrapper}>
      {(label || helper) && (
        <View style={styles.header}>
          <Text style={styles.label}>{label || "Progresso"}</Text>
          <Text style={styles.helper}>{helper || `${safeValue}%`}</Text>
        </View>
      )}
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${safeValue}%` }]} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: {
    marginTop: spacing.sm,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: spacing.xs,
  },
  label: {
    color: colors.textSoft,
    fontSize: 13,
    fontWeight: "700",
  },
  helper: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
  },
  track: {
    height: 10,
    backgroundColor: colors.surfaceStrong,
    borderRadius: radii.pill,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
  },
})
