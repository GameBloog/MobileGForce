import { useState } from "react"
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from "react-native"
import { useAuth } from "../../../providers/AuthProvider"
import { AppButton } from "../../../shared/components/AppButton"
import { AppCard } from "../../../shared/components/AppCard"
import { AppInput } from "../../../shared/components/AppInput"
import { colors } from "../../../shared/theme/tokens"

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
      behavior={Platform.select({ ios: "padding", android: undefined })}
      style={styles.container}
    >
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>G-Force Coach</Text>
        <Text style={styles.title}>Seu acompanhamento agora no celular</Text>
        <Text style={styles.description}>
          Faça login com sua conta de aluno para acessar treino, dieta, evolução e
          suas mídias em um fluxo pensado para o mobile.
        </Text>
      </View>

      <AppCard title="Entrar" subtitle="Use o mesmo email e senha do site">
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

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <AppButton
          title="Entrar no app"
          onPress={handleLogin}
          loading={loading}
          disabled={!email.trim() || !password}
        />
      </AppCard>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    backgroundColor: colors.background,
  },
  hero: {
    marginBottom: 24,
  },
  eyebrow: {
    color: colors.textSoft,
    textTransform: "uppercase",
    letterSpacing: 1.6,
    fontWeight: "800",
    fontSize: 12,
    marginBottom: 10,
  },
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: "900",
    lineHeight: 34,
  },
  description: {
    color: colors.textMuted,
    marginTop: 10,
    lineHeight: 22,
    fontSize: 15,
  },
  error: {
    color: "#fca5a5",
    marginBottom: 12,
    fontSize: 13,
    fontWeight: "600",
  },
})
