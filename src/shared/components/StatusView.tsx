import { ActivityIndicator, StyleSheet, Text, View } from "react-native"
import { AppButton } from "./AppButton"
import { colors } from "../theme/tokens"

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
      {loading ? <ActivityIndicator size="large" color={colors.primary} /> : null}
      <Text style={styles.title}>{title}</Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}
      {actionLabel && onAction ? (
        <View style={styles.action}>
          <AppButton title={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "800",
    marginTop: 14,
    textAlign: "center",
  },
  description: {
    color: colors.textMuted,
    textAlign: "center",
    marginTop: 8,
    lineHeight: 20,
  },
  action: {
    width: "100%",
    maxWidth: 280,
    marginTop: 16,
  },
})
