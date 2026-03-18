import { useMemo, useState } from "react"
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
import { StatusView } from "../shared/components/StatusView"
import { colors } from "../shared/theme/tokens"
import type { AppTab } from "./types"

const tabs: {
  key: AppTab
  label: string
  shortLabel: string
}[] = [
  { key: "dashboard", label: "Início", shortLabel: "IN" },
  { key: "perfil", label: "Perfil", shortLabel: "PF" },
  { key: "treino", label: "Treino", shortLabel: "TR" },
  { key: "dieta", label: "Dieta", shortLabel: "DT" },
  { key: "evolucao", label: "Evolução", shortLabel: "EV" },
  { key: "arquivos", label: "Mídia", shortLabel: "MD" },
]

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

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />

      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>G-Force Coach</Text>
          <Text style={styles.subtitle}>Aluno mobile</Text>
        </View>
        <Pressable
          onPress={() => {
            void logout()
          }}
          style={styles.logoutButton}
        >
          <Text style={styles.logoutText}>Sair</Text>
        </Pressable>
      </View>

      <View style={styles.content}>{content}</View>

      <View style={styles.tabBar}>
        {tabs.map((tab) => {
          const active = tab.key === activeTab
          return (
            <Pressable
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              style={[styles.tabItem, active && styles.tabItemActive]}
            >
              <Text style={[styles.tabShortLabel, active && styles.tabShortLabelActive]}>
                {tab.shortLabel}
              </Text>
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                {tab.label}
              </Text>
            </Pressable>
          )
        })}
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
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  brand: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: 0.3,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 2,
    textTransform: "uppercase",
    letterSpacing: 1.1,
  },
  logoutButton: {
    minWidth: 64,
    height: 40,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    backgroundColor: colors.surfaceStrong,
    borderWidth: 1,
    borderColor: colors.border,
  },
  logoutText: {
    color: colors.text,
    fontWeight: "800",
    fontSize: 13,
  },
  content: {
    flex: 1,
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 16,
  },
  tabItemActive: {
    backgroundColor: colors.primary,
  },
  tabLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "700",
    marginTop: 4,
  },
  tabShortLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1,
  },
  tabShortLabelActive: {
    color: colors.background,
  },
  tabLabelActive: {
    color: colors.background,
  },
})
