import { apiRequest } from "../../shared/api/client"
import type {
  CreateDataSubjectRequestInput,
  DataSubjectRequest,
  PrivacyExportResponse,
  PrivacyPreferences,
  PrivacyPreferencesInput,
} from "../../shared/contracts/types"

export const privacyApi = {
  getPreferences: () =>
    apiRequest<PrivacyPreferences>("/privacy/preferences"),
  updatePreferences: (data: PrivacyPreferencesInput) =>
    apiRequest<PrivacyPreferences>("/privacy/preferences", {
      method: "PUT",
      body: data,
    }),
  createRequest: (data: CreateDataSubjectRequestInput) =>
    apiRequest<DataSubjectRequest>("/privacy/requests", {
      method: "POST",
      body: data,
    }),
  listRequests: () => apiRequest<DataSubjectRequest[]>("/privacy/requests"),
  exportData: () => apiRequest<PrivacyExportResponse>("/privacy/export"),
}
