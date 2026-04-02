import type { ReactNode } from "react"
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native"
import { colors, radii, shadows, spacing } from "../theme/tokens"

type CardTone = "default" | "soft" | "accent"

interface AppCardProps {
  title?: string
  subtitle?: string
  eyebrow?: string
  children: ReactNode
  tone?: CardTone
  style?: StyleProp<ViewStyle>
}

export function AppCard({
  title,
  subtitle,
  eyebrow,
  children,
  tone = "default",
  style,
}: AppCardProps) {
  return (
    <View style={[styles.card, toneStyles[tone], style]}>
      {(eyebrow || title || subtitle) && (
        <View style={styles.header}>
          {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
          {title ? <Text style={styles.title}>{title}</Text> : null}
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      )}
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.card,
  },
  header: {
    marginBottom: spacing.md,
  },
  eyebrow: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.2,
    marginBottom: 8,
    textTransform: "uppercase",
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "900",
    lineHeight: 24,
  },
  subtitle: {
    color: colors.textMuted,
    marginTop: 6,
    fontSize: 14,
    lineHeight: 20,
  },
})

const toneStyles = StyleSheet.create({
  default: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  soft: {
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.borderStrong,
  },
  accent: {
    backgroundColor: colors.surfaceAccent,
    borderColor: colors.borderStrong,
    ...shadows.accent,
  },
})
