import { apiRequest } from "../../shared/api/client"
import type {
  DietaCheckin,
  PlanoDieta,
  UpdateDietaRefeicaoCheckinDTO,
} from "../../shared/contracts/types"

export const dietApi = {
  getPlanoAtivo: (alunoId: string) =>
    apiRequest<PlanoDieta | null>(`/dietas/aluno/${alunoId}/ativo`, {
      allowNotFound: true,
    }),
  listCheckins: (alunoId: string, limit = 20) =>
    apiRequest<DietaCheckin[]>(`/dietas/aluno/${alunoId}/checkins`, {
      query: { limit },
    }),
  startCheckin: (dietaDiaId: string) =>
    apiRequest<DietaCheckin>("/dietas/checkins/start", {
      method: "POST",
      body: { dietaDiaId },
    }),
  updateRefeicao: (
    checkinId: string,
    dietaRefeicaoId: string,
    data: UpdateDietaRefeicaoCheckinDTO,
  ) =>
    apiRequest<DietaCheckin["refeicoes"][number]>(
      `/dietas/checkins/${checkinId}/refeicoes/${dietaRefeicaoId}`,
      {
        method: "PATCH",
        body: data,
      },
    ),
  finalizeCheckin: (checkinId: string, observacaoDia?: string) =>
    apiRequest<DietaCheckin>(`/dietas/checkins/${checkinId}/finalizar`, {
      method: "PATCH",
      body: observacaoDia ? { observacaoDia } : {},
    }),
}
