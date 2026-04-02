import { StyleSheet, Text, View } from "react-native"
import { colors, radii, spacing } from "../theme/tokens"

type AppBadgeVariant = "neutral" | "accent" | "success" | "warning" | "danger"

interface AppBadgeProps {
  label: string
  variant?: AppBadgeVariant
}

export function AppBadge({ label, variant = "neutral" }: AppBadgeProps) {
  return (
    <View style={[styles.badge, variantStyles[variant]]}>
      <Text style={[styles.text, textStyles[variant]]}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  text: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
})

const variantStyles = StyleSheet.create({
  neutral: {
    backgroundColor: colors.surfaceStrong,
    borderColor: colors.borderStrong,
  },
  accent: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accentStrong,
  },
  success: {
    backgroundColor: colors.successSoft,
    borderColor: colors.success,
  },
  warning: {
    backgroundColor: colors.warningSoft,
    borderColor: colors.warning,
  },
  danger: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.danger,
  },
})

const textStyles = StyleSheet.create({
  neutral: {
    color: colors.textSoft,
  },
  accent: {
    color: "#bfdbfe",
  },
  success: {
    color: "#bbf7d0",
  },
  warning: {
    color: "#fde68a",
  },
  danger: {
    color: "#fecaca",
  },
})
