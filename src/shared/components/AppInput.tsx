import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native"
import { colors, radii, spacing } from "../theme/tokens"

interface AppInputProps extends TextInputProps {
  label: string
  hint?: string
  containerStyle?: StyleProp<ViewStyle>
}

export function AppInput({
  label,
  hint,
  multiline,
  style,
  containerStyle,
  ...props
}: AppInputProps) {
  return (
    <View style={[styles.wrapper, containerStyle]}>
      <Text style={styles.label}>{label}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      <TextInput
        {...props}
        multiline={multiline}
        placeholderTextColor={colors.textFaint}
        selectionColor={colors.accent}
        style={[styles.input, multiline && styles.multiline, style]}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: spacing.sm,
  },
  label: {
    color: colors.textSoft,
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 6,
  },
  hint: {
    color: colors.textMuted,
    fontSize: 12,
    marginBottom: 6,
    lineHeight: 18,
  },
  input: {
    minHeight: 52,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.backgroundSoft,
    color: colors.text,
    paddingHorizontal: spacing.md,
    paddingVertical: 13,
    fontSize: 15,
    lineHeight: 20,
  },
  multiline: {
    minHeight: 110,
    textAlignVertical: "top",
  },
})
