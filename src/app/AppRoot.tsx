import { useMemo, useState } from "react"
import { Ionicons } from "@expo/vector-icons"
import {
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { StatusBar } from "expo-status-bar"
import { LoginScreen } from "../modules/auth/screens/LoginScreen"
import { DashboardScreen } from "../modules/dashboard/screens/DashboardScreen"
import { ProfileScreen } from "../modules/profile/screens/ProfileScreen"
import { TrainingScreen } from "../modules/training/screens/TrainingScreen"
import { DietScreen } from "../modules/diet/screens/DietScreen"
import { ProgressScreen } from "../modules/progress/screens/ProgressScreen"
import { MediaScreen } from "../modules/media/screens/MediaScreen"
import { AuthProvider, useAuth } from "../providers/AuthProvider"
import { AppBadge } from "../shared/components/AppBadge"
import { StatusView } from "../shared/components/StatusView"
import { colors, radii, spacing } from "../shared/theme/tokens"
import type { AppTab } from "./types"

type TabIconName = keyof typeof Ionicons.glyphMap

const tabs: {
  key: AppTab
  label: string
  icon: TabIconName
  activeIcon?: TabIconName
}[] = [
  { key: "dashboard", label: "Início", icon: "home-outline", activeIcon: "home" },
  { key: "perfil", label: "Perfil", icon: "person-outline", activeIcon: "person" },
  { key: "treino", label: "Treino", icon: "barbell-outline", activeIcon: "barbell" },
  { key: "dieta", label: "Dieta", icon: "restaurant-outline", activeIcon: "restaurant" },
  {
    key: "evolucao",
    label: "Evolução",
    icon: "stats-chart-outline",
    activeIcon: "stats-chart",
  },
  { key: "arquivos", label: "Mídia", icon: "images-outline", activeIcon: "images" },
]

const tabMeta: Record<
  AppTab,
  { badge: string; title: string; description: string }
> = {
  dashboard: {
    badge: "Área do aluno",
    title: "Tudo que sustenta sua evolução em um só lugar.",
    description: "Treino, dieta, progresso e conteúdo organizados para o ritmo do seu dia.",
  },
  perfil: {
    badge: "Seu cadastro",
    title: "Seu plano fica melhor quando o perfil está completo.",
    description: "Atualize dados, hábitos e contexto para deixar treino e dieta mais precisos.",
  },
  treino: {
    badge: "Treino ativo",
    title: "Execute o plano com clareza e registre o que realmente aconteceu.",
    description: "O mobile agora prioriza foco, progresso visível e ação rápida por exercício.",
  },
  dieta: {
    badge: "Rotina alimentar",
    title: "Acompanhe o dia alimentar com mais contexto e menos atrito.",
    description: "Metas, refeições e histórico aparecem em uma jornada mais parecida com o site.",
  },
  evolucao: {
    badge: "Métricas",
    title: "Veja tendência, variação e histórico sem depender do desktop.",
    description: "A evolução deixa de ser só uma lista e passa a mostrar leitura de progresso.",
  },
  arquivos: {
    badge: "Fotos e arquivos",
    title: "Seu acervo de acompanhamento merece uma experiência melhor.",
    description: "Envie fotos, acompanhe registros e abra arquivos recebidos sem se perder.",
  },
}

const getFirstName = (fullName?: string | null) => {
  if (!fullName) return "aluno"
  return fullName.trim().split(/\s+/)[0] || "aluno"
}

function MobileApp() {
  const { user, isLoading, logout, bootError, retryBoot } = useAuth()
  const [activeTab, setActiveTab] = useState<AppTab>("dashboard")

  const content = useMemo(() => {
    const props = { onNavigate: setActiveTab }
    switch (activeTab) {
      case "perfil":
        return <ProfileScreen {...props} />
      case "treino":
        return <TrainingScreen {...props} />
      case "dieta":
        return <DietScreen {...props} />
      case "evolucao":
        return <ProgressScreen {...props} />
      case "arquivos":
        return <MediaScreen {...props} />
      case "dashboard":
      default:
        return <DashboardScreen {...props} />
    }
  }, [activeTab])

  if (bootError) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="light" />
        <StatusView
          title="Não foi possível carregar"
          description={`${bootError} Verifique se o servidor está acessível e confirme o valor de EXPO_PUBLIC_API_URL.`}
          actionLabel="Tentar novamente"
          onAction={retryBoot}
        />
      </SafeAreaView>
    )
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="light" />
        <StatusView
          loading
          title="Carregando seu app"
          description="Validando sessão e preparando o ambiente."
        />
      </SafeAreaView>
    )
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="light" />
        <LoginScreen />
      </SafeAreaView>
    )
  }

  if (user.role !== "ALUNO") {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="light" />
        <StatusView
          title="Acesso restrito"
          description="Esta primeira versão do app atende apenas o papel de aluno."
          actionLabel="Sair"
          onAction={() => {
            void logout()
          }}
        />
      </SafeAreaView>
    )
  }

  const currentMeta = tabMeta[activeTab]

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />

      <View style={styles.headerCard}>
        <View style={styles.headerOrbPrimary} />
        <View style={styles.headerOrbSecondary} />

        <View style={styles.headerTopRow}>
          <View style={styles.brandRow}>
            <View style={styles.brandMark}>
              <Ionicons name="barbell" size={22} color={colors.background} />
            </View>
            <View>
              <Text style={styles.brand}>G-Force Coach</Text>
              <Text style={styles.brandSubline}>Aluno mobile</Text>
            </View>
          </View>

          <Pressable
            onPress={() => {
              void logout()
            }}
            style={styles.logoutButton}
          >
            <Ionicons name="log-out-outline" size={18} color={colors.textSoft} />
          </Pressable>
        </View>

        <AppBadge label={currentMeta.badge} variant="accent" />
        <Text style={styles.greeting}>Olá, {getFirstName(user.nome)}</Text>
        <Text style={styles.headerTitle}>{currentMeta.title}</Text>
        <Text style={styles.headerDescription}>{currentMeta.description}</Text>
      </View>

      <View style={styles.content}>{content}</View>

      <View style={styles.tabBarWrap}>
        <View style={styles.tabBar}>
          {tabs.map((tab) => {
            const active = tab.key === activeTab
            const iconColor = active ? colors.background : colors.textMuted
            const iconName = active ? tab.activeIcon ?? tab.icon : tab.icon
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={[styles.tabItem, active && styles.tabItemActive]}
                accessibilityRole="tab"
                accessibilityLabel={tab.label}
                accessibilityState={{ selected: active }}
              >
                <Ionicons
                  name={iconName}
                  size={20}
                  color={iconColor}
                  style={styles.tabIcon}
                />
                <Text
                  numberOfLines={1}
                  style={[styles.tabLabel, active && styles.tabLabelActive]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            )
          })}
        </View>
      </View>
    </SafeAreaView>
  )
}

export default function AppRoot() {
  return (
    <AuthProvider>
      <MobileApp />
    </AuthProvider>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerCard: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    borderRadius: radii.xl,
    backgroundColor: colors.surfaceAccent,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    overflow: "hidden",
  },
  headerOrbPrimary: {
    position: "absolute",
    top: -50,
    right: -20,
    width: 160,
    height: 160,
    borderRadius: 999,
    backgroundColor: "rgba(96, 165, 250, 0.14)",
  },
  headerOrbSecondary: {
    position: "absolute",
    bottom: -60,
    left: -30,
    width: 140,
    height: 140,
    borderRadius: 999,
    backgroundColor: "rgba(248, 250, 252, 0.05)",
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.lg,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  brandMark: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.sm,
  },
  brand: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: 0.3,
  },
  brandSubline: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1.1,
  },
  logoutButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.overlay,
    borderWidth: 1,
    borderColor: colors.border,
  },
  greeting: {
    color: colors.textSoft,
    fontSize: 14,
    fontWeight: "700",
    marginTop: spacing.lg,
    marginBottom: 8,
  },
  headerTitle: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "900",
    lineHeight: 30,
  },
  headerDescription: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: spacing.sm,
    maxWidth: 420,
  },
  content: {
    flex: 1,
    paddingTop: spacing.sm,
  },
  tabBarWrap: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    paddingTop: spacing.xs,
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.xl,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.sm,
    paddingHorizontal: 2,
    borderRadius: radii.md,
  },
  tabItemActive: {
    backgroundColor: colors.primary,
  },
  tabIcon: {
    marginBottom: 4,
  },
  tabLabel: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: "800",
    textAlign: "center",
  },
  tabLabelActive: {
    color: colors.background,
  },
})
