import { useState } from "react"
import { Ionicons } from "@expo/vector-icons"
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { useAuth } from "../../../providers/AuthProvider"
import { AppBadge } from "../../../shared/components/AppBadge"
import { AppButton } from "../../../shared/components/AppButton"
import { AppCard } from "../../../shared/components/AppCard"
import { AppInput } from "../../../shared/components/AppInput"
import { colors, radii, spacing } from "../../../shared/theme/tokens"

const highlights = [
  {
    title: "Treino no bolso",
    description: "Abra o dia certo, registre cargas e mantenha a consistência visível.",
    icon: "barbell-outline",
  },
  {
    title: "Dieta organizada",
    description: "Metas, refeições e observações ficam claras sem depender do desktop.",
    icon: "restaurant-outline",
  },
  {
    title: "Evolução legível",
    description: "Seus registros deixam de ser uma lista solta e viram leitura de progresso.",
    icon: "stats-chart-outline",
  },
] as const

export function LoginScreen() {
  const { login } = useAuth()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const handleLogin = async () => {
    setError("")
    setLoading(true)
    try {
      await login({ email, password })
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Erro ao entrar")
    } finally {
      setLoading(false)
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.select({ ios: "padding", android: "height" })}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <AppCard
          tone="accent"
          eyebrow="Acesso"
          title="Entrar"
          subtitle="Use o mesmo email e senha do site"
        >
          <AppInput
            label="Email"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            placeholder="voce@email.com"
          />
          <AppInput
            label="Senha"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            placeholder="Sua senha"
          />

          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={18} color="#fecaca" />
              <Text style={styles.error}>{error}</Text>
            </View>
          ) : null}

          <AppButton
            title="Entrar no app"
            description="Treino, dieta e evolução em um só lugar"
            onPress={handleLogin}
            loading={loading}
            disabled={!email.trim() || !password}
          />
        </AppCard>

        <View style={styles.hero}>
          <View style={styles.heroGlowPrimary} />
          <View style={styles.heroGlowSecondary} />
          <AppBadge label="Aluno mobile" variant="accent" />
          <Text style={styles.eyebrow}>G-Force Coach</Text>
          <Text style={styles.title}>
            Seu acompanhamento agora tem cara de produto também no celular.
          </Text>
          <Text style={styles.description}>
            Faça login com a mesma conta do site para acessar treino, dieta, evolução
            e mídia em uma experiência mais próxima do padrão do web.
          </Text>

          {highlights.map((item) => (
            <View key={item.title} style={styles.highlightCard}>
              <View style={styles.highlightIcon}>
                <Ionicons name={item.icon} size={18} color={colors.primary} />
              </View>
              <View style={styles.highlightBody}>
                <Text style={styles.highlightTitle}>{item.title}</Text>
                <Text style={styles.highlightDescription}>{item.description}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flexGrow: 1,
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  hero: {
    position: "relative",
    overflow: "hidden",
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceAccent,
    padding: spacing.xl,
    marginTop: "auto",
  },
  heroGlowPrimary: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: 999,
    top: -60,
    right: -30,
    backgroundColor: "rgba(96, 165, 250, 0.16)",
  },
  heroGlowSecondary: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 999,
    bottom: -50,
    left: -30,
    backgroundColor: "rgba(248, 250, 252, 0.06)",
  },
  eyebrow: {
    color: colors.textSoft,
    textTransform: "uppercase",
    letterSpacing: 1.6,
    fontWeight: "800",
    fontSize: 12,
    marginTop: spacing.lg,
    marginBottom: 10,
  },
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: "900",
    lineHeight: 36,
  },
  description: {
    color: colors.textMuted,
    marginTop: spacing.sm,
    lineHeight: 22,
    fontSize: 15,
    marginBottom: spacing.lg,
  },
  highlightCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: colors.overlay,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  highlightIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.sm,
  },
  highlightBody: {
    flex: 1,
  },
  highlightTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 4,
  },
  highlightDescription: {
    color: colors.textMuted,
    lineHeight: 18,
    fontSize: 13,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.dangerSoft,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.danger,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.sm,
  },
  error: {
    color: "#fecaca",
    marginLeft: spacing.xs,
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 18,
  },
})
