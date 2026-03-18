import type { ReactNode } from "react"
import { StyleSheet, Text, View } from "react-native"
import { colors } from "../theme/tokens"

interface AppCardProps {
  title?: string
  subtitle?: string
  children: ReactNode
}

export function AppCard({ title, subtitle, children }: AppCardProps) {
  return (
    <View style={styles.card}>
      {(title || subtitle) && (
        <View style={styles.header}>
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
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 16,
  },
  header: {
    marginBottom: 12,
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "800",
  },
  subtitle: {
    color: colors.textMuted,
    marginTop: 4,
    fontSize: 13,
  },
})
