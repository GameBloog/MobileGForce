import { apiRequest } from "../../shared/api/client"
import type {
  Aluno,
  UpdateAlunoDTO,
  YoutubeLatestContentResponse,
} from "../../shared/contracts/types"
import { cleanPayload } from "../../shared/utils/format"

export const alunoApi = {
  getMe: () => apiRequest<Aluno>("/alunos/me"),
  update: (alunoId: string, data: UpdateAlunoDTO) =>
    apiRequest<Aluno>(`/alunos/${alunoId}`, {
      method: "PUT",
      body: cleanPayload(data as Record<string, unknown>),
    }),
  getLatestYoutubeVideo: () =>
    apiRequest<YoutubeLatestContentResponse>("/content/youtube/latest"),
}
