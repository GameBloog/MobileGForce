import { apiRequest } from "../../shared/api/client"
import type { ArquivoAluno, FotoShape } from "../../shared/contracts/types"

interface UploadPhotoInput {
  uri: string
  fileName: string
  mimeType: string
  description?: string
}

export const mediaApi = {
  listPhotos: (alunoId: string) =>
    apiRequest<FotoShape[]>(`/fotos-shape/aluno/${alunoId}`),
  uploadPhoto: async (input: UploadPhotoInput) => {
    const formData = new FormData()
    formData.append("file", {
      uri: input.uri,
      name: input.fileName,
      type: input.mimeType,
    } as any)
    if (input.description?.trim()) {
      formData.append("descricao", input.description.trim())
    }

    return apiRequest<FotoShape>("/fotos-shape", {
      method: "POST",
      body: formData,
    })
  },
  deletePhoto: (id: string) =>
    apiRequest<void>(`/fotos-shape/${id}`, {
      method: "DELETE",
    }),
  listFiles: (alunoId: string) =>
    apiRequest<ArquivoAluno[]>(`/arquivos-aluno/aluno/${alunoId}`),
}
