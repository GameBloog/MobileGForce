export type UserRole = "ADMIN" | "PROFESSOR" | "ALUNO"
export type SexoBiologico = "MASCULINO" | "FEMININO"
export type CheckinStatus = "INICIADO" | "CONCLUIDO"
export type ObjetivoDieta = "MANTER" | "PERDER" | "GANHAR"
export type MetricaEvolucao =
  | "pesoKg"
  | "cinturaCm"
  | "quadrilCm"
  | "pescocoCm"
  | "percentualGordura"
  | "massaMuscularKg"
  | "bracoEsquerdoCm"
  | "bracoDireitoCm"
  | "pernaEsquerdaCm"
  | "pernaDireitaCm"

export interface User {
  id: string
  nome: string
  email: string
  role: UserRole
  createdAt: string
  updatedAt: string
}

export interface LoginDTO {
  email: string
  password: string
}

export interface LoginResponse {
  token: string
  user: User
}

export interface Aluno {
  id: string
  userId: string
  professorId: string
  ativo: boolean
  sexoBiologico?: SexoBiologico | null
  telefone?: string | null
  alturaCm?: number | null
  pesoKg?: number | null
  idade?: number | null
  cinturaCm?: number | null
  quadrilCm?: number | null
  pescocoCm?: number | null
  alimentos_quer_diario?: string[] | null
  alimentos_nao_comem?: string[] | null
  alergias_alimentares?: string[] | null
  dores_articulares?: string | null
  suplementos_consumidos?: string[] | null
  dias_treino_semana?: number | null
  frequencia_horarios_refeicoes?: string | null
  objetivos_atuais?: string | null
  toma_remedio?: boolean | null
  remedios_uso?: string | null
  createdAt: string
  updatedAt: string
  user?: User
}

export interface UpdateAlunoDTO {
  sexoBiologico?: SexoBiologico
  telefone?: string
  alturaCm?: number
  pesoKg?: number
  idade?: number
  cinturaCm?: number
  quadrilCm?: number
  pescocoCm?: number
  alimentos_quer_diario?: string[]
  alimentos_nao_comem?: string[]
  alergias_alimentares?: string[]
  suplementos_consumidos?: string[]
  dores_articulares?: string
  dias_treino_semana?: number
  frequencia_horarios_refeicoes?: string
  objetivos_atuais?: string
  toma_remedio?: boolean
  remedios_uso?: string
}

export interface YoutubeLatestVideo {
  videoId: string
  title: string
  publishedAt: string
  thumbnailUrl: string
  watchUrl: string
  embedUrl: string
  channelTitle: string
}

export interface YoutubeLatestContentResponse {
  video: YoutubeLatestVideo | null
  channelUrl: string
  cached: boolean
  fetchedAt: string | null
  stale: boolean
}

export interface HistoricoEvolucao {
  id: string
  alunoId: string
  pesoKg?: number | null
  alturaCm?: number | null
  cinturaCm?: number | null
  quadrilCm?: number | null
  pescocoCm?: number | null
  bracoEsquerdoCm?: number | null
  bracoDireitoCm?: number | null
  pernaEsquerdaCm?: number | null
  pernaDireitaCm?: number | null
  percentualGordura?: number | null
  massaMuscularKg?: number | null
  observacoes?: string | null
  registradoPor: string
  dataRegistro: string
  createdAt: string
}

export type GrupamentoMuscular =
  | "PEITO"
  | "COSTAS"
  | "PERNAS"
  | "OMBRO"
  | "BICEPS"
  | "TRICEPS"
  | "ABDOMEN"
  | "GLUTEOS"
  | "CARDIO"
  | "OUTRO"

export interface Exercicio {
  id: string
  nome: string
  descricao?: string | null
  grupamentoMuscular: GrupamentoMuscular
}

export interface TreinoDiaExercicio {
  id: string
  treinoDiaId: string
  exercicioId: string
  ordem: number
  series?: number | null
  repeticoes?: string | null
  cargaSugerida?: number | null
  observacoes?: string | null
  metodo?: string | null
  createdAt: string
  updatedAt: string
  exercicio: Exercicio
}

export interface TreinoDia {
  id: string
  planoTreinoId: string
  titulo: string
  ordem: number
  diaSemana?: number | null
  observacoes?: string | null
  metodo?: string | null
  createdAt: string
  updatedAt: string
  exercicios: TreinoDiaExercicio[]
}

export interface PlanoTreino {
  id: string
  alunoId: string
  professorId: string
  nome: string
  observacoes?: string | null
  ativo: boolean
  createdAt: string
  updatedAt: string
  dias: TreinoDia[]
}

export interface TreinoExercicioCheckin {
  id: string
  checkinId: string
  treinoDiaExercicioId: string
  exercicioId: string
  concluido: boolean
  cargaReal?: number | null
  repeticoesReal?: string | null
  comentarioAluno?: string | null
  createdAt: string
  updatedAt: string
  exercicio: Exercicio
  treinoDiaExercicio: TreinoDiaExercicio
}

export interface TreinoCheckin {
  id: string
  alunoId: string
  professorId: string
  planoTreinoId: string
  treinoDiaId: string
  status: CheckinStatus
  iniciadoEm: string
  finalizadoEm?: string | null
  dataTreino: string
  comentarioAluno?: string | null
  comentarioProfessor?: string | null
  createdAt: string
  updatedAt: string
  treinoDia: TreinoDia
  exercicios: TreinoExercicioCheckin[]
}

export interface TimelineEventoTreino {
  id: string
  tipo:
    | "TREINO_INICIADO"
    | "EXERCICIO_CONCLUIDO"
    | "TREINO_FINALIZADO"
    | "COMENTARIO_PROFESSOR"
  dataHora: string
  checkinId: string
  treinoDiaTitulo: string
  descricao: string
  exercicioNome?: string
  cargaReal?: number | null
  repeticoesReal?: string | null
}

export interface ProgressPontoTreino {
  data: string
  cargaReal: number | null
  repeticoesReal: string | null
}

export interface ProgressSerieTreino {
  exercicioId: string
  exercicioNome: string
  grupamentoMuscular: GrupamentoMuscular
  pontos: ProgressPontoTreino[]
}

export interface UpdateExercicioCheckinDTO {
  concluido?: boolean
  cargaReal?: number
  repeticoesReal?: string
  comentarioAluno?: string
}

export interface DietaRefeicaoItem {
  id: string
  dietaRefeicaoId: string
  alimentoId: string
  ordem: number
  quantidadeGramas: number
  calorias: number
  proteinas: number
  carboidratos: number
  gorduras: number
  observacoes?: string | null
}

export interface DietaRefeicao {
  id: string
  dietaDiaId: string
  nome: string
  ordem: number
  horario?: string | null
  observacoes?: string | null
  itens: DietaRefeicaoItem[]
}

export interface DietaDia {
  id: string
  planoDietaId: string
  titulo: string
  ordem: number
  diaSemana?: number | null
  observacoes?: string | null
  refeicoes: DietaRefeicao[]
}

export interface PlanoDieta {
  id: string
  alunoId: string
  professorId: string
  nome: string
  objetivo: ObjetivoDieta
  percentualGordura?: number | null
  massaMagraKg?: number | null
  tmbKcal?: number | null
  fatorAtividade?: number | null
  caloriasMeta: number
  proteinasMetaG: number
  carboidratosMetaG: number
  gordurasMetaG: number
  observacoes?: string | null
  ativo: boolean
  createdAt: string
  updatedAt: string
  dias: DietaDia[]
}

export interface DietaRefeicaoCheckin {
  id: string
  checkinId: string
  dietaRefeicaoId: string
  concluida: boolean
  observacaoAluno?: string | null
  createdAt: string
  updatedAt: string
  dietaRefeicao: DietaRefeicao
}

export interface DietaCheckin {
  id: string
  alunoId: string
  professorId: string
  planoDietaId: string
  dietaDiaId: string
  status: CheckinStatus
  iniciadoEm: string
  finalizadoEm?: string | null
  dataDieta: string
  observacaoDia?: string | null
  comentarioProfessor?: string | null
  createdAt: string
  updatedAt: string
  dietaDia: DietaDia
  refeicoes: DietaRefeicaoCheckin[]
}

export interface UpdateDietaRefeicaoCheckinDTO {
  concluida?: boolean
  observacaoAluno?: string
}

export interface FotoShape {
  id: string
  alunoId: string
  url: string
  publicId: string
  descricao: string | null
  createdAt: string
}

export type TipoArquivo = "TREINO" | "DIETA"

export interface ArquivoAluno {
  id: string
  alunoId: string
  professorId: string
  tipo: TipoArquivo
  titulo: string
  descricao: string | null
  url: string
  publicId: string
  createdAt: string
  updatedAt: string
}
