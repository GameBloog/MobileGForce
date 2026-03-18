import { apiRequest } from "../../shared/api/client"
import type { HistoricoEvolucao } from "../../shared/contracts/types"

export const progressApi = {
  listHistory: (alunoId: string, limit = 30) =>
    apiRequest<HistoricoEvolucao[]>(`/alunos/${alunoId}/historico`, {
      query: { limite: limit },
    }),
}
