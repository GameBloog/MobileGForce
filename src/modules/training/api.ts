import { apiRequest } from "../../shared/api/client"
import type {
  PlanoTreino,
  ProgressSerieTreino,
  TimelineEventoTreino,
  TreinoCheckin,
  UpdateExercicioCheckinDTO,
} from "../../shared/contracts/types"

export const trainingApi = {
  getPlanoAtivo: (alunoId: string) =>
    apiRequest<PlanoTreino | null>(`/treinos/aluno/${alunoId}/ativo`, {
      allowNotFound: true,
    }),
  listCheckins: (alunoId: string, limit = 20) =>
    apiRequest<TreinoCheckin[]>(`/treinos/aluno/${alunoId}/checkins`, {
      query: { limit },
    }),
  listTimeline: (alunoId: string, limit = 20) =>
    apiRequest<TimelineEventoTreino[]>(`/treinos/aluno/${alunoId}/timeline`, {
      query: { limit },
    }),
  listProgress: (alunoId: string) =>
    apiRequest<ProgressSerieTreino[]>(`/treinos/aluno/${alunoId}/progresso`),
  startCheckin: (treinoDiaId: string) =>
    apiRequest<TreinoCheckin>("/treinos/checkins/start", {
      method: "POST",
      body: { treinoDiaId },
    }),
  updateExercicio: (
    checkinId: string,
    treinoDiaExercicioId: string,
    data: UpdateExercicioCheckinDTO,
  ) =>
    apiRequest<TreinoCheckin["exercicios"][number]>(
      `/treinos/checkins/${checkinId}/exercicios/${treinoDiaExercicioId}`,
      {
        method: "PATCH",
        body: data,
      },
    ),
  finalizeCheckin: (checkinId: string, comentarioAluno?: string) =>
    apiRequest<TreinoCheckin>(`/treinos/checkins/${checkinId}/finalizar`, {
      method: "PATCH",
      body: comentarioAluno ? { comentarioAluno } : {},
    }),
}
