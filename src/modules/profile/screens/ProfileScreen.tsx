import { useEffect, useMemo, useState } from "react"
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { Ionicons } from "@expo/vector-icons"
import { alunoApi } from "../../aluno/api"
import { AppBadge } from "../../../shared/components/AppBadge"
import { AppButton } from "../../../shared/components/AppButton"
import { AppCard } from "../../../shared/components/AppCard"
import { AppInput } from "../../../shared/components/AppInput"
import { AppMetricCard } from "../../../shared/components/AppMetricCard"
import { AppProgressBar } from "../../../shared/components/AppProgressBar"
import { StatusView } from "../../../shared/components/StatusView"
import type { Aluno, SexoBiologico, UpdateAlunoDTO } from "../../../shared/contracts/types"
import type { AppTab, ScreenScrollHandler } from "../../../app/types"
import { colors, spacing } from "../../../shared/theme/tokens"
import {
  fromCommaSeparated,
  parseOptionalNumber,
  toCommaSeparated,
} from "../../../shared/utils/format"

interface ProfileScreenProps {
  onNavigate: (tab: AppTab) => void
  onScroll?: ScreenScrollHandler
}

interface ProfileFormState {
  telefone: string
  sexoBiologico: "" | SexoBiologico
  alturaCm: string
  pesoKg: string
  idade: string
  cinturaCm: string
  quadrilCm: string
  pescocoCm: string
  alimentosDiario: string
  alimentosNaoCome: string
  alergias: string
  suplementos: string
  doresArticulares: string
  diasTreinoSemana: string
  frequenciaRefeicoes: string
  objetivosAtuais: string
  tomaRemedio: "" | "SIM" | "NAO"
  remediosUso: string
}

const emptyForm: ProfileFormState = {
  telefone: "",
  sexoBiologico: "",
  alturaCm: "",
  pesoKg: "",
  idade: "",
  cinturaCm: "",
  quadrilCm: "",
  pescocoCm: "",
  alimentosDiario: "",
  alimentosNaoCome: "",
  alergias: "",
  suplementos: "",
  doresArticulares: "",
  diasTreinoSemana: "",
  frequenciaRefeicoes: "",
  objetivosAtuais: "",
  tomaRemedio: "",
  remediosUso: "",
}

function buildForm(aluno: Aluno): ProfileFormState {
  return {
    telefone: aluno.telefone || "",
    sexoBiologico: aluno.sexoBiologico || "",
    alturaCm: aluno.alturaCm ? String(aluno.alturaCm) : "",
    pesoKg: aluno.pesoKg ? String(aluno.pesoKg) : "",
    idade: aluno.idade ? String(aluno.idade) : "",
    cinturaCm: aluno.cinturaCm ? String(aluno.cinturaCm) : "",
    quadrilCm: aluno.quadrilCm ? String(aluno.quadrilCm) : "",
    pescocoCm: aluno.pescocoCm ? String(aluno.pescocoCm) : "",
    alimentosDiario: toCommaSeparated(aluno.alimentos_quer_diario),
    alimentosNaoCome: toCommaSeparated(aluno.alimentos_nao_comem),
    alergias: toCommaSeparated(aluno.alergias_alimentares),
    suplementos: toCommaSeparated(aluno.suplementos_consumidos),
    doresArticulares: aluno.dores_articulares || "",
    diasTreinoSemana: aluno.dias_treino_semana
      ? String(aluno.dias_treino_semana)
      : "",
    frequenciaRefeicoes: aluno.frequencia_horarios_refeicoes || "",
    objetivosAtuais: aluno.objetivos_atuais || "",
    tomaRemedio:
      aluno.toma_remedio === null || aluno.toma_remedio === undefined
        ? ""
        : aluno.toma_remedio
          ? "SIM"
          : "NAO",
    remediosUso: aluno.remedios_uso || "",
  }
}

const getFirstName = (name?: string | null) => {
  if (!name) return "aluno"
  return name.trim().split(/\s+/)[0] || "aluno"
}

const formatMetric = (value: string, suffix: string) =>
  value.trim() ? `${value.trim()} ${suffix}` : "-"

const getMissingProfileActions = (form: ProfileFormState) => {
  const actions = [
    !form.telefone.trim() ? "telefone" : null,
    !form.sexoBiologico ? "sexo biológico" : null,
    !form.alturaCm.trim() ? "altura" : null,
    !form.pesoKg.trim() ? "peso" : null,
    !form.objetivosAtuais.trim() ? "objetivo atual" : null,
    !form.alimentosDiario.trim() ? "alimentos preferidos" : null,
  ].filter(Boolean)
  return actions.slice(0, 3)
}

export function ProfileScreen({ onNavigate, onScroll }: ProfileScreenProps) {
  const [aluno, setAluno] = useState<Aluno | null>(null)
  const [form, setForm] = useState<ProfileFormState>(emptyForm)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  const load = async (mode: "initial" | "refresh" = "initial") => {
    if (mode === "initial") {
      setLoading(true)
    } else {
      setRefreshing(true)
    }

    try {
      const alunoData = await alunoApi.getMe()
      setAluno(alunoData)
      setForm(buildForm(alunoData))
      setError("")
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Erro ao carregar perfil")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const completion = useMemo(() => {
    const fields = [
      form.telefone,
      form.sexoBiologico,
      form.alturaCm,
      form.pesoKg,
      form.idade,
      form.objetivosAtuais,
      form.diasTreinoSemana,
      form.frequenciaRefeicoes,
      form.alimentosDiario,
      form.tomaRemedio,
    ]
    const filled = fields.filter((value) => String(value).trim()).length
    return Math.round((filled / fields.length) * 100)
  }, [form])
  const missingActions = useMemo(() => getMissingProfileActions(form), [form])

  const updateField = (field: keyof ProfileFormState, value: string) => {
    setForm((previous) => ({ ...previous, [field]: value }))
  }

  const handleSave = async () => {
    if (!aluno) return
    if (form.tomaRemedio === "SIM" && !form.remediosUso.trim()) {
      Alert.alert("Validação", "Informe quais remédios você utiliza.")
      return
    }

    const payload: UpdateAlunoDTO = {}

    payload.telefone = form.telefone.trim()
    if (form.sexoBiologico) payload.sexoBiologico = form.sexoBiologico
    if (form.alturaCm) payload.alturaCm = parseOptionalNumber(form.alturaCm)
    if (form.pesoKg) payload.pesoKg = parseOptionalNumber(form.pesoKg)
    if (form.idade) payload.idade = parseOptionalNumber(form.idade)
    if (form.cinturaCm) payload.cinturaCm = parseOptionalNumber(form.cinturaCm)
    if (form.quadrilCm) payload.quadrilCm = parseOptionalNumber(form.quadrilCm)
    if (form.pescocoCm) payload.pescocoCm = parseOptionalNumber(form.pescocoCm)
    payload.dores_articulares = form.doresArticulares.trim()
    if (form.diasTreinoSemana) {
      payload.dias_treino_semana = parseOptionalNumber(form.diasTreinoSemana)
    }
    payload.frequencia_horarios_refeicoes = form.frequenciaRefeicoes.trim()
    payload.objetivos_atuais = form.objetivosAtuais.trim()
    if (form.tomaRemedio === "SIM") payload.toma_remedio = true
    if (form.tomaRemedio === "NAO") payload.toma_remedio = false
    payload.remedios_uso = form.remediosUso.trim()

    const alimentosDiario = fromCommaSeparated(form.alimentosDiario)
    payload.alimentos_quer_diario = alimentosDiario
    const alimentosNaoCome = fromCommaSeparated(form.alimentosNaoCome)
    payload.alimentos_nao_comem = alimentosNaoCome
    const alergias = fromCommaSeparated(form.alergias)
    payload.alergias_alimentares = alergias
    const suplementos = fromCommaSeparated(form.suplementos)
    payload.suplementos_consumidos = suplementos

    setSaving(true)
    try {
      const updated = await alunoApi.update(aluno.id, payload)
      setAluno(updated)
      setForm(buildForm(updated))
      Alert.alert("Perfil atualizado", "Seus dados foram salvos com sucesso.")
    } catch (saveError) {
      Alert.alert(
        "Erro ao salvar",
        saveError instanceof Error ? saveError.message : "Erro inesperado",
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading && !aluno) {
    return (
      <StatusView
        loading
        title="Carregando seu perfil"
        description="Buscando suas informações atuais."
      />
    )
  }

  if (error && !aluno) {
    return (
      <StatusView
        title="Não foi possível carregar o perfil"
        description={error}
        actionLabel="Tentar novamente"
        onAction={() => {
          void load()
        }}
      />
    )
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      onScroll={onScroll}
      scrollEventThrottle={16}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            void load("refresh")
          }}
          tintColor={colors.accent}
        />
      }
    >
      <AppCard
        tone="accent"
        eyebrow="Perfil"
        title={getFirstName(aluno?.user?.nome)}
        subtitle={aluno?.user?.email || "Sem email"}
      >
        <View style={styles.badgeRow}>
          <AppBadge label={aluno?.ativo ? "Aluno ativo" : "Cadastro pendente"} variant={aluno?.ativo ? "success" : "warning"} />
          <AppBadge label="Mesmo cadastro do site" variant="accent" />
        </View>

        <AppProgressBar
          value={completion}
          label="Completude do perfil"
          helper={`${completion}% preenchido`}
        />

        <View style={styles.metricGrid}>
          <AppMetricCard
            label="Altura"
            value={formatMetric(form.alturaCm, "cm")}
            helper="Dados principais"
            tone="accent"
            style={styles.halfMetric}
          />
          <AppMetricCard
            label="Peso"
            value={formatMetric(form.pesoKg, "kg")}
            helper="Dados principais"
            tone="accent"
            style={styles.halfMetric}
          />
          <AppMetricCard
            label="Treino por semana"
            value={form.diasTreinoSemana || "-"}
            helper="Dias declarados"
            style={styles.fullMetric}
          />
        </View>
      </AppCard>

      <AppCard title="Próxima ação recomendada" subtitle="Use isso como guia para completar o cadastro">
        {missingActions.length > 0 ? (
          <Text style={styles.helperText}>
            Complete {missingActions.join(", ")} para deixar seu acompanhamento mais preciso.
          </Text>
        ) : (
          <Text style={styles.helperText}>
            Seu perfil essencial está completo. Revise medidas e saúde quando houver mudanças.
          </Text>
        )}
      </AppCard>

      <AppCard title="Dados principais" subtitle="Informações centrais para o acompanhamento">
        <AppInput
          label="Telefone"
          value={form.telefone}
          onChangeText={(value) => updateField("telefone", value)}
          placeholder="(11) 99999-9999"
          keyboardType="phone-pad"
        />

        <Text style={styles.groupLabel}>Sexo biológico</Text>
        <View style={styles.choiceRow}>
          <AppButton
            title="Masculino"
            compact
            variant={form.sexoBiologico === "MASCULINO" ? "primary" : "secondary"}
            onPress={() => updateField("sexoBiologico", "MASCULINO")}
            style={styles.choiceButton}
          />
          <AppButton
            title="Feminino"
            compact
            variant={form.sexoBiologico === "FEMININO" ? "primary" : "secondary"}
            onPress={() => updateField("sexoBiologico", "FEMININO")}
            style={styles.choiceButton}
          />
        </View>
      </AppCard>

      <AppCard title="Medidas e rotina" subtitle="Esses dados ajudam a deixar treino e evolução mais úteis">
        <AppInput
          label="Altura (cm)"
          value={form.alturaCm}
          onChangeText={(value) => updateField("alturaCm", value)}
          keyboardType="numeric"
        />
        <AppInput
          label="Peso (kg)"
          value={form.pesoKg}
          onChangeText={(value) => updateField("pesoKg", value)}
          keyboardType="numeric"
        />
        <AppInput
          label="Idade"
          value={form.idade}
          onChangeText={(value) => updateField("idade", value)}
          keyboardType="numeric"
        />
        <AppInput
          label="Dias de treino por semana"
          value={form.diasTreinoSemana}
          onChangeText={(value) => updateField("diasTreinoSemana", value)}
          keyboardType="numeric"
        />
        <AppInput
          label="Dores articulares"
          value={form.doresArticulares}
          onChangeText={(value) => updateField("doresArticulares", value)}
          multiline
        />
        <AppInput
          label="Objetivos atuais"
          value={form.objetivosAtuais}
          onChangeText={(value) => updateField("objetivosAtuais", value)}
          multiline
        />
      </AppCard>

      <AppCard title="Medidas complementares" subtitle="Use estas medidas para melhorar leitura de evolução">
        <AppInput
          label="Cintura (cm)"
          value={form.cinturaCm}
          onChangeText={(value) => updateField("cinturaCm", value)}
          keyboardType="numeric"
        />
        <AppInput
          label="Quadril (cm)"
          value={form.quadrilCm}
          onChangeText={(value) => updateField("quadrilCm", value)}
          keyboardType="numeric"
        />
        <AppInput
          label="Pescoço (cm)"
          value={form.pescocoCm}
          onChangeText={(value) => updateField("pescocoCm", value)}
          keyboardType="numeric"
        />
      </AppCard>

      <AppCard title="Alimentação" subtitle="Preferências e rotina alimentar usadas para o plano">
        <AppInput
          label="Alimentos que quer no dia a dia"
          hint="Separe por vírgula"
          value={form.alimentosDiario}
          onChangeText={(value) => updateField("alimentosDiario", value)}
          multiline
        />
        <AppInput
          label="Alimentos que não come"
          hint="Separe por vírgula"
          value={form.alimentosNaoCome}
          onChangeText={(value) => updateField("alimentosNaoCome", value)}
          multiline
        />
        <AppInput
          label="Alergias alimentares"
          hint="Separe por vírgula"
          value={form.alergias}
          onChangeText={(value) => updateField("alergias", value)}
          multiline
        />
        <AppInput
          label="Suplementos consumidos"
          hint="Separe por vírgula"
          value={form.suplementos}
          onChangeText={(value) => updateField("suplementos", value)}
          multiline
        />
        <AppInput
          label="Frequência e horários das refeições"
          value={form.frequenciaRefeicoes}
          onChangeText={(value) => updateField("frequenciaRefeicoes", value)}
          multiline
        />
      </AppCard>

      <AppCard title="Saúde" subtitle="Contexto clínico que pode alterar decisões de treino e dieta">
        <Text style={styles.groupLabel}>Toma remédio?</Text>
        <View style={styles.choiceRow}>
          <AppButton
            title="Sim"
            compact
            variant={form.tomaRemedio === "SIM" ? "primary" : "secondary"}
            onPress={() => updateField("tomaRemedio", "SIM")}
            style={styles.choiceButton}
          />
          <AppButton
            title="Não"
            compact
            variant={form.tomaRemedio === "NAO" ? "primary" : "secondary"}
            onPress={() => updateField("tomaRemedio", "NAO")}
            style={styles.choiceButton}
          />
        </View>
        <AppInput
          label="Quais remédios utiliza?"
          value={form.remediosUso}
          onChangeText={(value) => updateField("remediosUso", value)}
          multiline
        />
      </AppCard>

      <AppButton
        title="Salvar perfil"
        description="Atualizar os mesmos dados usados no site"
        icon={<Ionicons name="save-outline" size={18} color={colors.background} />}
        onPress={handleSave}
        loading={saving}
      />
      <AppButton
        title="Voltar ao dashboard"
        variant="ghost"
        icon={<Ionicons name="arrow-back-outline" size={18} color={colors.textSoft} />}
        onPress={() => onNavigate("dashboard")}
      />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: spacing.sm,
  },
  metricGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginTop: spacing.md,
  },
  halfMetric: {
    width: "48%",
  },
  fullMetric: {
    width: "100%",
  },
  groupLabel: {
    color: colors.textSoft,
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 10,
  },
  choiceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  choiceButton: {
    width: "48%",
  },
  helperText: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
})
