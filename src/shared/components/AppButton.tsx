import type { ReactNode } from "react"
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native"
import { colors, radii, spacing } from "../theme/tokens"

type Variant = "primary" | "secondary" | "ghost" | "danger"

interface AppButtonProps {
  title: string
  onPress: () => void
  variant?: Variant
  disabled?: boolean
  loading?: boolean
  compact?: boolean
  description?: string
  icon?: ReactNode
  align?: "center" | "left"
  style?: StyleProp<ViewStyle>
  textStyle?: StyleProp<TextStyle>
}

export function AppButton({
  title,
  onPress,
  variant = "primary",
  disabled = false,
  loading = false,
  compact = false,
  description,
  icon,
  align = "center",
  style,
  textStyle,
}: AppButtonProps) {
  const isDisabled = disabled || loading
  const leftAligned = align === "left"

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        compact && styles.compact,
        leftAligned && styles.leftAligned,
        variantStyles[variant],
        isDisabled && styles.disabled,
        pressed && !isDisabled && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={spinnerColors[variant]} />
      ) : (
        <View style={[styles.content, leftAligned && styles.contentLeft]}>
          {icon ? <View style={styles.icon}>{icon}</View> : null}
          <View style={[styles.textWrap, leftAligned && styles.textWrapLeft]}>
            <Text
              style={[
                styles.text,
                textStyles[variant],
                leftAligned && styles.textLeft,
                textStyle,
              ]}
            >
              {title}
            </Text>
            {description ? (
              <Text
                style={[
                  styles.description,
                  descriptionStyles[variant],
                  leftAligned && styles.textLeft,
                ]}
              >
                {description}
              </Text>
            ) : null}
          </View>
        </View>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
  },
  compact: {
    minHeight: 42,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.sm,
  },
  leftAligned: {
    alignItems: "stretch",
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  contentLeft: {
    justifyContent: "flex-start",
  },
  icon: {
    marginRight: spacing.sm,
  },
  textWrap: {
    alignItems: "center",
  },
  textWrapLeft: {
    alignItems: "flex-start",
    flex: 1,
  },
  disabled: {
    opacity: 0.55,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  text: {
    fontSize: 15,
    fontWeight: "800",
  },
  textLeft: {
    textAlign: "left",
  },
  description: {
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
})

const variantStyles = StyleSheet.create({
  primary: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryMuted,
  },
  secondary: {
    backgroundColor: colors.surfaceStrong,
    borderColor: colors.borderStrong,
  },
  ghost: {
    backgroundColor: "transparent",
    borderColor: colors.border,
  },
  danger: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.danger,
  },
})

const textStyles = StyleSheet.create({
  primary: {
    color: colors.background,
  },
  secondary: {
    color: colors.text,
  },
  ghost: {
    color: colors.text,
  },
  danger: {
    color: colors.text,
  },
})

const descriptionStyles = StyleSheet.create({
  primary: {
    color: colors.backgroundSoft,
  },
  secondary: {
    color: colors.textMuted,
  },
  ghost: {
    color: colors.textMuted,
  },
  danger: {
    color: "#fecaca",
  },
})

const spinnerColors: Record<Variant, string> = {
  primary: colors.background,
  secondary: colors.text,
  ghost: colors.text,
  danger: colors.text,
}
