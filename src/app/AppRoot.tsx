import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Ionicons } from "@expo/vector-icons"
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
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
import { LegalAcceptanceScreen } from "../modules/legal/screens/LegalAcceptanceScreen"
import { HelpOnboardingScreen } from "../modules/onboarding/screens/HelpOnboardingScreen"
import { PrivacyScreen } from "../modules/privacy/screens/PrivacyScreen"
import { completeOnboardingItemQuietly } from "../modules/onboarding/api"
import { AuthProvider, useAuth } from "../providers/AuthProvider"
import { AuthenticatedHeader } from "../shared/components/AuthenticatedHeader"
import { StatusView } from "../shared/components/StatusView"
import { colors, radii, spacing } from "../shared/theme/tokens"
import type { AppTab, ScreenScrollHandler } from "./types"

type SecondaryScreen = "ajuda" | "privacidade" | null

type TabIconName = keyof typeof Ionicons.glyphMap

const HEADER_COLLAPSE_OFFSET = 64
const HEADER_EXPAND_OFFSET = 0
const HEADER_EXPAND_DEBOUNCE_MS = 120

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
  { key: "fotos", label: "Fotos", icon: "images-outline", activeIcon: "images" },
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
  fotos: {
    badge: "Fotos",
    title: "Seu acervo de acompanhamento merece uma experiência melhor.",
    description: "Envie fotos de shape e acompanhe seus registros visuais em poucos toques.",
  },
}

function MobileApp() {
  const { user, isLoading, logout, bootError, legalPending, retryBoot } = useAuth()
  const { height: windowHeight } = useWindowDimensions()
  const [activeTab, setActiveTab] = useState<AppTab>("dashboard")
  const [secondaryScreen, setSecondaryScreen] = useState<SecondaryScreen>(null)
  const [headerCollapsed, setHeaderCollapsed] = useState(false)
  const headerExpandTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const cancelScheduledHeaderExpansion = useCallback(() => {
    if (!headerExpandTimeoutRef.current) return
    clearTimeout(headerExpandTimeoutRef.current)
    headerExpandTimeoutRef.current = null
  }, [])

  const scheduleHeaderExpansion = useCallback(() => {
    if (headerExpandTimeoutRef.current) return
    headerExpandTimeoutRef.current = setTimeout(() => {
      headerExpandTimeoutRef.current = null
      setHeaderCollapsed(false)
    }, HEADER_EXPAND_DEBOUNCE_MS)
  }, [])

  const expandHeader = useCallback(() => {
    cancelScheduledHeaderExpansion()
    setHeaderCollapsed(false)
  }, [cancelScheduledHeaderExpansion])

  const closeSecondaryScreen = useCallback(() => {
    expandHeader()
    setSecondaryScreen(null)
  }, [expandHeader])

  const navigateToTab = useCallback((tab: AppTab) => {
    expandHeader()
    setSecondaryScreen(null)
    setActiveTab(tab)
    if (tab === "treino") {
      void completeOnboardingItemQuietly("OPEN_FIRST_WORKOUT")
    }
  }, [expandHeader])

  const handleScreenScroll = useCallback<ScreenScrollHandler>((event) => {
    const scrollY = Math.max(0, event.nativeEvent.contentOffset.y)
    if (scrollY >= HEADER_COLLAPSE_OFFSET) {
      cancelScheduledHeaderExpansion()
      setHeaderCollapsed((current) => (current ? current : true))
      return
    }
    if (scrollY <= HEADER_EXPAND_OFFSET) {
      scheduleHeaderExpansion()
      return
    }
    cancelScheduledHeaderExpansion()
  }, [cancelScheduledHeaderExpansion, scheduleHeaderExpansion])

  useEffect(() => {
    expandHeader()
  }, [activeTab, expandHeader, secondaryScreen])

  useEffect(
    () => () => {
      cancelScheduledHeaderExpansion()
    },
    [cancelScheduledHeaderExpansion],
  )

  const openHelp = useCallback(() => {
    expandHeader()
    setSecondaryScreen("ajuda")
  }, [expandHeader])

  const openPrivacy = useCallback(() => {
    expandHeader()
    setSecondaryScreen("privacidade")
  }, [expandHeader])

  const content = useMemo(() => {
    if (secondaryScreen === "ajuda") {
      return (
        <HelpOnboardingScreen
          onNavigate={navigateToTab}
          onBack={closeSecondaryScreen}
          onScroll={handleScreenScroll}
        />
      )
    }
    if (secondaryScreen === "privacidade") {
      return (
        <PrivacyScreen
          onBack={closeSecondaryScreen}
          onScroll={handleScreenScroll}
        />
      )
    }

    const props = { onNavigate: navigateToTab, onScroll: handleScreenScroll }
    switch (activeTab) {
      case "perfil":
        return <ProfileScreen {...props} />
      case "treino":
        return <TrainingScreen {...props} />
      case "dieta":
        return <DietScreen {...props} />
      case "evolucao":
        return <ProgressScreen {...props} />
      case "fotos":
        return <MediaScreen {...props} />
      case "dashboard":
      default:
        return <DashboardScreen {...props} />
    }
  }, [
    activeTab,
    closeSecondaryScreen,
    handleScreenScroll,
    navigateToTab,
    secondaryScreen,
  ])

  if (bootError) {
    return (
      <>
        <StatusBar style="light" />
        <StatusView
          title="Não foi possível carregar"
          description={`${bootError} Verifique se o servidor está acessível e confirme o valor de EXPO_PUBLIC_API_URL.`}
          actionLabel="Tentar novamente"
          onAction={retryBoot}
        />
      </>
    )
  }

  if (isLoading) {
    return (
      <>
        <StatusBar style="light" />
        <StatusView
          loading
          title="Carregando seu app"
          description="Validando sessão e preparando o ambiente."
        />
      </>
    )
  }

  if (!user) {
    return (
      <>
        <StatusBar style="light" />
        <LoginScreen />
      </>
    )
  }

  if (user.role !== "ALUNO") {
    return (
      <>
        <StatusBar style="light" />
        <StatusView
          title="Acesso restrito"
          description="Esta primeira versão do app atende apenas o papel de aluno."
          actionLabel="Sair"
          onAction={() => {
            void logout()
          }}
        />
      </>
    )
  }

  if (legalPending) {
    return (
      <>
        <StatusBar style="light" />
        <LegalAcceptanceScreen
          onAccepted={retryBoot}
          onLogout={() => {
            void logout()
          }}
        />
      </>
    )
  }

  const currentMeta = tabMeta[activeTab]
  const maxExpandedHeaderHeight = Math.round(windowHeight * 0.25)

  return (
    <>
      <StatusBar style="light" />

      <AuthenticatedHeader
        badge={currentMeta.badge}
        title={currentMeta.title}
        description={currentMeta.description}
        userName={user.nome}
        collapsed={headerCollapsed}
        maxExpandedHeight={maxExpandedHeaderHeight}
        onHelp={openHelp}
        onPrivacy={openPrivacy}
        onLogout={() => {
          void logout()
        }}
      />

      <View style={styles.content}>{content}</View>

      {secondaryScreen ? null : (
        <View style={styles.tabBarWrap}>
          <View style={styles.tabBar}>
            {tabs.map((tab) => {
              const active = tab.key === activeTab
              const iconColor = active ? colors.background : colors.textMuted
              const iconName = active ? tab.activeIcon ?? tab.icon : tab.icon
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => navigateToTab(tab.key)}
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
      )}
    </>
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
