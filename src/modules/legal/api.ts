import { apiRequest } from "../../shared/api/client"
import type {
  AcceptedDocument,
  LegalAcceptanceResponse,
  LegalDocumentsResponse,
} from "../../shared/contracts/types"

export const legalApi = {
  currentDocuments: () =>
    apiRequest<LegalDocumentsResponse>("/legal/documents/current", {
      skipUnauthorizedHandler: true,
    }),
  accept: (acceptedDocuments: AcceptedDocument[]) =>
    apiRequest<LegalAcceptanceResponse>("/legal/acceptances", {
      method: "POST",
      body: { acceptedDocuments },
    }),
}
