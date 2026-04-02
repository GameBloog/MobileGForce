import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native"
import { colors, radii, spacing } from "../theme/tokens"

type MetricTone = "default" | "accent" | "success" | "warning"

interface AppMetricCardProps {
  label: string
  value: string
  helper?: string
  tone?: MetricTone
  style?: StyleProp<ViewStyle>
}

export function AppMetricCard({
  label,
  value,
  helper,
  tone = "default",
  style,
}: AppMetricCardProps) {
  return (
    <View style={[styles.card, toneStyles[tone], style]}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
      {helper ? <Text style={styles.helper}>{helper}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    minHeight: 112,
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  label: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  value: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "900",
    marginTop: spacing.sm,
    lineHeight: 28,
  },
  helper: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: spacing.xs,
  },
})

const toneStyles = StyleSheet.create({
  default: {
    backgroundColor: colors.backgroundSoft,
    borderColor: colors.border,
  },
  accent: {
    backgroundColor: colors.surfaceAccent,
    borderColor: colors.borderStrong,
  },
  success: {
    backgroundColor: colors.successSoft,
    borderColor: colors.success,
  },
  warning: {
    backgroundColor: colors.warningSoft,
    borderColor: colors.warning,
  },
})
