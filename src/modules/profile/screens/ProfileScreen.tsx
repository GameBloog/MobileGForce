import { useEffect, useState } from "react"
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { alunoApi } from "../../aluno/api"
import { AppButton } from "../../../shared/components/AppButton"
import { AppCard } from "../../../shared/components/AppCard"
import { AppInput } from "../../../shared/components/AppInput"
import { StatusView } from "../../../shared/components/StatusView"
import type { Aluno, SexoBiologico, UpdateAlunoDTO } from "../../../shared/contracts/types"
import type { AppTab } from "../../../app/types"
import { colors } from "../../../shared/theme/tokens"
import {
  fromCommaSeparated,
  parseOptionalNumber,
  toCommaSeparated,
} from "../../../shared/utils/format"

interface ProfileScreenProps {
  onNavigate: (tab: AppTab) => void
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

export function ProfileScreen({ onNavigate }: ProfileScreenProps) {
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

    if (form.telefone.trim()) payload.telefone = form.telefone.trim()
    if (form.sexoBiologico) payload.sexoBiologico = form.sexoBiologico
    if (form.alturaCm) payload.alturaCm = parseOptionalNumber(form.alturaCm)
    if (form.pesoKg) payload.pesoKg = parseOptionalNumber(form.pesoKg)
    if (form.idade) payload.idade = parseOptionalNumber(form.idade)
    if (form.cinturaCm) payload.cinturaCm = parseOptionalNumber(form.cinturaCm)
    if (form.quadrilCm) payload.quadrilCm = parseOptionalNumber(form.quadrilCm)
    if (form.pescocoCm) payload.pescocoCm = parseOptionalNumber(form.pescocoCm)
    if (form.doresArticulares.trim()) {
      payload.dores_articulares = form.doresArticulares.trim()
    }
    if (form.diasTreinoSemana) {
      payload.dias_treino_semana = parseOptionalNumber(form.diasTreinoSemana)
    }
    if (form.frequenciaRefeicoes.trim()) {
      payload.frequencia_horarios_refeicoes = form.frequenciaRefeicoes.trim()
    }
    if (form.objetivosAtuais.trim()) {
      payload.objetivos_atuais = form.objetivosAtuais.trim()
    }
    if (form.tomaRemedio === "SIM") payload.toma_remedio = true
    if (form.tomaRemedio === "NAO") payload.toma_remedio = false
    if (form.remediosUso.trim()) payload.remedios_uso = form.remediosUso.trim()

    const alimentosDiario = fromCommaSeparated(form.alimentosDiario)
    if (alimentosDiario.length) payload.alimentos_quer_diario = alimentosDiario
    const alimentosNaoCome = fromCommaSeparated(form.alimentosNaoCome)
    if (alimentosNaoCome.length) payload.alimentos_nao_comem = alimentosNaoCome
    const alergias = fromCommaSeparated(form.alergias)
    if (alergias.length) payload.alergias_alimentares = alergias
    const suplementos = fromCommaSeparated(form.suplementos)
    if (suplementos.length) payload.suplementos_consumidos = suplementos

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
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            void load("refresh")
          }}
          tintColor={colors.primary}
        />
      }
    >
      <AppCard title="Seu cadastro" subtitle="Os mesmos dados usados no site">
        <Text style={styles.readOnly}>
          Nome: {aluno?.user?.nome || "Não informado"}
        </Text>
        <Text style={styles.readOnly}>
          Email: {aluno?.user?.email || "Não informado"}
        </Text>
      </AppCard>

      <AppCard title="Dados principais">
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
          />
          <AppButton
            title="Feminino"
            compact
            variant={form.sexoBiologico === "FEMININO" ? "primary" : "secondary"}
            onPress={() => updateField("sexoBiologico", "FEMININO")}
          />
        </View>
      </AppCard>

      <AppCard title="Medidas">
        <AppInput label="Altura (cm)" value={form.alturaCm} onChangeText={(value) => updateField("alturaCm", value)} keyboardType="numeric" />
        <AppInput label="Peso (kg)" value={form.pesoKg} onChangeText={(value) => updateField("pesoKg", value)} keyboardType="numeric" />
        <AppInput label="Idade" value={form.idade} onChangeText={(value) => updateField("idade", value)} keyboardType="numeric" />
        <AppInput label="Cintura (cm)" value={form.cinturaCm} onChangeText={(value) => updateField("cinturaCm", value)} keyboardType="numeric" />
        <AppInput label="Quadril (cm)" value={form.quadrilCm} onChangeText={(value) => updateField("quadrilCm", value)} keyboardType="numeric" />
        <AppInput label="Pescoço (cm)" value={form.pescocoCm} onChangeText={(value) => updateField("pescocoCm", value)} keyboardType="numeric" />
      </AppCard>

      <AppCard title="Treino e rotina">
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

      <AppCard title="Alimentação">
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

      <AppCard title="Saúde">
        <Text style={styles.groupLabel}>Toma remédio?</Text>
        <View style={styles.choiceRow}>
          <AppButton
            title="Sim"
            compact
            variant={form.tomaRemedio === "SIM" ? "primary" : "secondary"}
            onPress={() => updateField("tomaRemedio", "SIM")}
          />
          <AppButton
            title="Não"
            compact
            variant={form.tomaRemedio === "NAO" ? "primary" : "secondary"}
            onPress={() => updateField("tomaRemedio", "NAO")}
          />
        </View>
        <AppInput
          label="Quais remédios utiliza?"
          value={form.remediosUso}
          onChangeText={(value) => updateField("remediosUso", value)}
          multiline
        />
      </AppCard>

      <AppButton title="Salvar perfil" onPress={handleSave} loading={saving} />
      <AppButton title="Voltar ao dashboard" variant="ghost" onPress={() => onNavigate("dashboard")} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 36,
  },
  readOnly: {
    color: colors.textSoft,
    marginBottom: 8,
    lineHeight: 20,
  },
  groupLabel: {
    color: colors.textSoft,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 10,
  },
  choiceRow: {
    flexDirection: "row",
  },
})
