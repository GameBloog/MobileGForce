import { ActivityIndicator, StyleSheet, Text, View } from "react-native"
import { AppBadge } from "./AppBadge"
import { AppButton } from "./AppButton"
import { colors, spacing } from "../theme/tokens"

interface StatusViewProps {
  title: string
  description?: string
  loading?: boolean
  actionLabel?: string
  onAction?: () => void
}

export function StatusView({
  title,
  description,
  loading = false,
  actionLabel,
  onAction,
}: StatusViewProps) {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <AppBadge label={loading ? "Sincronizando" : "Status"} variant="accent" />
        {loading ? <ActivityIndicator size="large" color={colors.accent} style={styles.loader} /> : null}
        <Text style={styles.title}>{title}</Text>
        {description ? <Text style={styles.description}>{description}</Text> : null}
        {actionLabel && onAction ? (
          <View style={styles.action}>
            <AppButton title={actionLabel} onPress={onAction} />
          </View>
        ) : null}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
    alignItems: "center",
  },
  loader: {
    marginTop: spacing.lg,
  },
  title: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "900",
    marginTop: spacing.lg,
    textAlign: "center",
    lineHeight: 28,
  },
  description: {
    color: colors.textMuted,
    textAlign: "center",
    marginTop: spacing.sm,
    lineHeight: 20,
  },
  action: {
    width: "100%",
    marginTop: spacing.lg,
  },
})
