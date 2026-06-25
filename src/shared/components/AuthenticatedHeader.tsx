import { Ionicons } from "@expo/vector-icons"
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { AppBadge } from "./AppBadge"
import { colors, radii, spacing } from "../theme/tokens"

interface AuthenticatedHeaderProps {
  badge: string
  title: string
  description: string
  userName?: string | null
  collapsed: boolean
  maxExpandedHeight?: number
  onHelp: () => void
  onPrivacy: () => void
  onLogout: () => void
}

const getFirstName = (fullName?: string | null) => {
  if (!fullName) return "aluno"
  return fullName.trim().split(/\s+/)[0] || "aluno"
}

export function AuthenticatedHeader({
  badge,
  title,
  description,
  userName,
  collapsed,
  maxExpandedHeight,
  onHelp,
  onPrivacy,
  onLogout,
}: AuthenticatedHeaderProps) {
  return (
    <View
      style={[
        styles.headerCard,
        collapsed ? styles.headerCardCollapsed : styles.headerCardExpanded,
        !collapsed && maxExpandedHeight ? { maxHeight: maxExpandedHeight } : null,
      ]}
    >
      <View style={styles.headerOrbPrimary} />
      {!collapsed ? <View style={styles.headerOrbSecondary} /> : null}

      <View style={styles.headerTopRow}>
        <View style={styles.brandRow}>
          <View style={[styles.brandMark, collapsed && styles.brandMarkCollapsed]}>
            <Ionicons
              name="barbell"
              size={collapsed ? 18 : 20}
              color={colors.background}
            />
          </View>
          <View style={styles.brandTextWrap}>
            <Text
              style={[styles.brand, collapsed && styles.brandCollapsed]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              G-Force Coach
            </Text>
            <Text style={styles.brandSubline} numberOfLines={1}>
              Aluno mobile
            </Text>
          </View>
        </View>

        <View style={styles.headerActions}>
          <Pressable
            onPress={onHelp}
            style={[styles.headerActionButton, collapsed && styles.headerActionButtonCollapsed]}
            accessibilityLabel="Abrir ajuda"
          >
            <Ionicons name="help-circle-outline" size={18} color={colors.textSoft} />
          </Pressable>
          <Pressable
            onPress={onPrivacy}
            style={[styles.headerActionButton, collapsed && styles.headerActionButtonCollapsed]}
            accessibilityLabel="Abrir privacidade"
          >
            <Ionicons name="shield-checkmark-outline" size={18} color={colors.textSoft} />
          </Pressable>
          <Pressable
            onPress={onLogout}
            style={[styles.headerActionButton, collapsed && styles.headerActionButtonCollapsed]}
            accessibilityLabel="Sair"
          >
            <Ionicons name="log-out-outline" size={18} color={colors.textSoft} />
          </Pressable>
        </View>
      </View>

      <View style={styles.metaRow}>
        <AppBadge label={badge} variant="accent" />
        <Text
          style={[styles.greeting, collapsed && styles.greetingCollapsed]}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          Olá, {getFirstName(userName)}
        </Text>
      </View>

      <Text
        style={[styles.headerTitle, collapsed && styles.headerTitleCollapsed]}
        numberOfLines={collapsed ? 1 : 2}
        ellipsizeMode="tail"
      >
        {title}
      </Text>
      {!collapsed ? (
        <Text style={styles.headerDescription} numberOfLines={1} ellipsizeMode="tail">
          {description}
        </Text>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  headerCard: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    borderRadius: radii.xl,
    backgroundColor: colors.surfaceAccent,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    overflow: "hidden",
  },
  headerCardExpanded: {
    paddingHorizontal: spacing.md,
    paddingTop: 14,
    paddingBottom: 16,
  },
  headerCardCollapsed: {
    paddingHorizontal: spacing.md,
    paddingTop: 10,
    paddingBottom: 12,
  },
  headerOrbPrimary: {
    position: "absolute",
    top: -58,
    right: -34,
    width: 150,
    height: 150,
    borderRadius: 999,
    backgroundColor: "rgba(96, 165, 250, 0.14)",
  },
  headerOrbSecondary: {
    position: "absolute",
    bottom: -68,
    left: -38,
    width: 130,
    height: 130,
    borderRadius: 999,
    backgroundColor: "rgba(248, 250, 252, 0.05)",
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
  },
  brandMark: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.sm,
  },
  brandMarkCollapsed: {
    width: 32,
    height: 32,
  },
  brandTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  brand: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "900",
    letterSpacing: 0.2,
  },
  brandCollapsed: {
    fontSize: 14,
  },
  brandSubline: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 1,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  headerActions: {
    flexDirection: "row",
    marginLeft: spacing.sm,
  },
  headerActionButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.overlay,
    borderWidth: 1,
    borderColor: colors.border,
    marginLeft: spacing.xs,
  },
  headerActionButtonCollapsed: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: spacing.sm,
    minWidth: 0,
  },
  greeting: {
    flex: 1,
    color: colors.textSoft,
    fontSize: 13,
    fontWeight: "700",
    marginLeft: spacing.sm,
  },
  greetingCollapsed: {
    fontSize: 12,
  },
  headerTitle: {
    color: colors.text,
    fontSize: 19,
    fontWeight: "900",
    lineHeight: 23,
    marginTop: spacing.sm,
  },
  headerTitleCollapsed: {
    fontSize: 15,
    lineHeight: 19,
  },
  headerDescription: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 3,
  },
})
