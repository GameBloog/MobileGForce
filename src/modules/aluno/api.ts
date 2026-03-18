import { apiRequest } from "../../shared/api/client"
import type {
  Aluno,
  UpdateAlunoDTO,
  YoutubeLatestContentResponse,
} from "../../shared/contracts/types"
import { cleanPayload } from "../../shared/utils/format"

export const alunoApi = {
  getMe: async () => {
    const alunos = await apiRequest<Aluno[]>("/alunos")
    const meuAluno = alunos[0]

    if (!meuAluno) {
      throw new Error("Registro de aluno não encontrado para este usuário.")
    }

    return meuAluno
  },
  update: (alunoId: string, data: UpdateAlunoDTO) =>
    apiRequest<Aluno>(`/alunos/${alunoId}`, {
      method: "PUT",
      body: cleanPayload(data as Record<string, unknown>),
    }),
  getLatestYoutubeVideo: () =>
    apiRequest<YoutubeLatestContentResponse>("/content/youtube/latest"),
}
