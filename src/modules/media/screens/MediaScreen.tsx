import { useEffect, useState } from "react"
import {
  Alert,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { Ionicons } from "@expo/vector-icons"
import * as ImagePicker from "expo-image-picker"
import { alunoApi } from "../../aluno/api"
import { mediaApi } from "../api"
import { completeOnboardingItemQuietly } from "../../onboarding/api"
import { AppButton } from "../../../shared/components/AppButton"
import { AppCard } from "../../../shared/components/AppCard"
import { AppInput } from "../../../shared/components/AppInput"
import { AppMetricCard } from "../../../shared/components/AppMetricCard"
import { StatusView } from "../../../shared/components/StatusView"
import type { FotoShape } from "../../../shared/contracts/types"
import type { AppTab, ScreenScrollHandler } from "../../../app/types"
import { colors, radii, spacing } from "../../../shared/theme/tokens"
import { formatDateTime } from "../../../shared/utils/format"

interface MediaScreenProps {
  onNavigate: (tab: AppTab) => void
  onScroll?: ScreenScrollHandler
}

const MAX_IMAGE_SIZE_BYTES = 8 * 1024 * 1024

export function MediaScreen({ onNavigate, onScroll }: MediaScreenProps) {
  const [photos, setPhotos] = useState<FotoShape[]>([])
  const [description, setDescription] = useState("")
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState("")

  const load = async (mode: "initial" | "refresh" = "initial") => {
    if (mode === "initial") {
      setLoading(true)
    } else {
      setRefreshing(true)
    }

    try {
      const aluno = await alunoApi.getMe()
      const latestPhotos = await mediaApi.listPhotos(aluno.id)
      setPhotos(latestPhotos)
      setError("")
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Erro ao carregar mídias")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const uploadFromAsset = async (asset: ImagePicker.ImagePickerAsset) => {
    const mimeType = asset.mimeType || "image/jpeg"
    if (!mimeType.startsWith("image/")) {
      Alert.alert("Arquivo inválido", "Envie apenas imagens para fotos de shape.")
      return
    }
    if (asset.fileSize && asset.fileSize > MAX_IMAGE_SIZE_BYTES) {
      Alert.alert("Imagem muito grande", "Envie uma imagem de até 8 MB.")
      return
    }

    setUploading(true)
    try {
      await mediaApi.uploadPhoto({
        uri: asset.uri,
        fileName: asset.fileName || asset.uri.split("/").pop() || "shape.jpg",
        mimeType,
        description: description.trim() || undefined,
      })
      void completeOnboardingItemQuietly("SEND_FIRST_PHOTO")
      setDescription("")
      await load()
    } catch (uploadError) {
      Alert.alert(
        "Erro ao enviar foto",
        uploadError instanceof Error ? uploadError.message : "Erro inesperado",
      )
    } finally {
      setUploading(false)
    }
  }

  const handlePickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!permission.granted) {
      Alert.alert("Permissão necessária", "Autorize o acesso às fotos para enviar imagens.")
      return
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [4, 5],
      quality: 0.8,
    })

    if (!result.canceled && result.assets[0]) {
      await uploadFromAsset(result.assets[0])
    }
  }

  const handleTakePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync()
    if (!permission.granted) {
      Alert.alert("Permissão necessária", "Autorize o acesso à câmera para tirar fotos.")
      return
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [4, 5],
      quality: 0.8,
    })

    if (!result.canceled && result.assets[0]) {
      await uploadFromAsset(result.assets[0])
    }
  }

  const handleDeletePhoto = (id: string) => {
    Alert.alert("Excluir foto", "Deseja remover esta foto de shape?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Excluir",
        style: "destructive",
        onPress: () => {
          void (async () => {
            try {
              await mediaApi.deletePhoto(id)
              await load()
            } catch (deleteError) {
              Alert.alert(
                "Erro ao excluir",
                deleteError instanceof Error ? deleteError.message : "Erro inesperado",
              )
            }
          })()
        },
      },
    ])
  }

  if (loading && photos.length === 0) {
    return (
      <StatusView
        loading
        title="Carregando fotos"
        description="Buscando suas fotos de shape."
      />
    )
  }

  if (error && photos.length === 0) {
    return (
      <StatusView
        title="Não foi possível carregar as fotos"
        description={error}
        actionLabel="Tentar novamente"
        onAction={() => {
          void load()
        }}
      />
    )
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      onScroll={onScroll}
      scrollEventThrottle={16}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            void load("refresh")
          }}
          tintColor={colors.accent}
        />
      }
    >
      <AppCard
        tone="accent"
        eyebrow="Fotos"
        title="Seu acervo de shape"
        subtitle="Registre sua evolução visual com câmera ou galeria."
      >
        <View style={styles.metricGrid}>
          <AppMetricCard
            label="Fotos"
            value={String(photos.length)}
            helper="Registros enviados por você"
            tone="accent"
            style={styles.fullMetric}
          />
        </View>
      </AppCard>

      <AppCard title="Enviar nova foto" subtitle="Escolha a origem e descreva o contexto do registro">
        {uploading ? (
          <Text style={styles.uploadHint}>Enviando foto. Mantenha o app aberto até concluir.</Text>
        ) : null}
        <AppInput
          label="Descrição da próxima foto"
          value={description}
          onChangeText={setDescription}
          placeholder="Ex.: evolução março, frente relaxada"
        />
        <View style={styles.actionRow}>
          <View style={styles.actionCell}>
            <AppButton
              title="Galeria"
              description="Escolher imagem já existente"
              icon={<Ionicons name="images-outline" size={18} color={colors.background} />}
              onPress={() => {
                void handlePickImage()
              }}
              loading={uploading}
            />
          </View>
          <View style={styles.actionCell}>
            <AppButton
              title="Câmera"
              description="Registrar agora"
              variant="secondary"
              icon={<Ionicons name="camera-outline" size={18} color={colors.textSoft} />}
              onPress={() => {
                void handleTakePhoto()
              }}
              loading={uploading}
            />
          </View>
        </View>
      </AppCard>

      <AppCard title="Minhas fotos de shape" subtitle="Acompanhe o histórico visual da sua evolução">
        {photos.length > 0 ? (
          <View style={styles.photoGrid}>
            {photos.map((photo) => (
              <View key={photo.id} style={styles.photoCard}>
                <Image source={{ uri: photo.url }} style={styles.photo} />
                <Text style={styles.photoDescription}>{photo.descricao || "Sem descrição"}</Text>
                <Text style={styles.photoMeta}>{formatDateTime(photo.createdAt)}</Text>
                <AppButton
                  title="Excluir"
                  compact
                  variant="danger"
                  onPress={() => handleDeletePhoto(photo.id)}
                />
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.emptyText}>Nenhuma foto enviada ainda.</Text>
        )}
      </AppCard>

      <AppButton
        title="Voltar ao dashboard"
        variant="ghost"
        icon={<Ionicons name="arrow-back-outline" size={18} color={colors.textSoft} />}
        onPress={() => onNavigate("dashboard")}
      />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  metricGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  fullMetric: {
    width: "100%",
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  actionCell: {
    width: "48%",
  },
  photoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  photoCard: {
    width: "48%",
    backgroundColor: colors.backgroundSoft,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  photo: {
    width: "100%",
    aspectRatio: 4 / 5,
    borderRadius: radii.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.surfaceStrong,
  },
  photoDescription: {
    color: colors.text,
    fontWeight: "800",
    marginBottom: 4,
    lineHeight: 18,
  },
  photoMeta: {
    color: colors.textMuted,
    marginBottom: spacing.sm,
    fontSize: 12,
    lineHeight: 18,
  },
  emptyText: {
    color: colors.textMuted,
    lineHeight: 20,
  },
  uploadHint: {
    color: colors.textSoft,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: spacing.sm,
  },
})
