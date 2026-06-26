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
      skipUnauthorizedHandler: true,
    }),
  refresh: () =>
    apiRequest<LoginResponse>("/auth/refresh", {
      method: "POST",
      skipUnauthorizedHandler: true,
    }),
  logout: () =>
    apiRequest<void>("/auth/logout", {
      method: "POST",
      skipUnauthorizedHandler: true,
    }),
  me: () => apiRequest<User>("/auth/me"),
}
