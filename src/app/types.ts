import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native"

export type AppTab =
  | "dashboard"
  | "perfil"
  | "treino"
  | "dieta"
  | "evolucao"
  | "fotos"

export type ScreenScrollHandler = (
  event: NativeSyntheticEvent<NativeScrollEvent>,
) => void
