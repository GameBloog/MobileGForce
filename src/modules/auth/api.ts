import { apiRequest } from "../../shared/api/client"
import type { LoginDTO, LoginResponse, User } from "../../shared/contracts/types"

export const authApi = {
  login: (data: LoginDTO) =>
    apiRequest<LoginResponse>("/auth/login", {
      method: "POST",
      body: {
        ...data,
        email: data.email.toLowerCase().trim(),
      },
    }),
  me: () => apiRequest<User>("/auth/me"),
}
