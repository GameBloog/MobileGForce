import { apiRequest } from "../../shared/api/client"
import type { OnboardingResponse } from "../../shared/contracts/types"

export const onboardingApi = {
  get: () => apiRequest<OnboardingResponse>("/onboarding"),
  progress: (currentStepKey: string) =>
    apiRequest<OnboardingResponse>("/onboarding/progress", {
      method: "POST",
      body: { currentStepKey },
    }),
  complete: () =>
    apiRequest<OnboardingResponse>("/onboarding/complete", {
      method: "POST",
    }),
  dismiss: () =>
    apiRequest<OnboardingResponse>("/onboarding/dismiss", {
      method: "POST",
    }),
  restart: () =>
    apiRequest<OnboardingResponse>("/onboarding/restart", {
      method: "POST",
    }),
  completeChecklistItem: (key: string) =>
    apiRequest<OnboardingResponse>("/onboarding/checklist/complete", {
      method: "POST",
      body: { key },
    }),
}

export const completeOnboardingItemQuietly = async (key: string) => {
  try {
    await onboardingApi.completeChecklistItem(key)
  } catch {
    // Onboarding progress must never block the primary student action.
  }
}
