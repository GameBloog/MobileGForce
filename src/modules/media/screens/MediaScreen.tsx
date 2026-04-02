import { useEffect, useState } from "react"
import {
  Alert,
  Image,
  Linking,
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
import { AppBadge } from "../../../shared/components/AppBadge"
import { AppButton } from "../../../shared/components/AppButton"
import { AppCard } from "../../../shared/components/AppCard"
import { AppInput } from "../../../shared/components/AppInput"
import { AppMetricCard } from "../../../shared/components/AppMetricCard"
import { StatusView } from "../../../shared/components/StatusView"
import type { ArquivoAluno, FotoShape } from "../../../shared/contracts/types"
import type { AppTab } from "../../../app/types"
import { colors, radii, spacing } from "../../../shared/theme/tokens"
import { formatDateTime } from "../../../shared/utils/format"

interface MediaScreenProps {
  onNavigate: (tab: AppTab) => void
}

export function MediaScreen({ onNavigate }: MediaScreenProps) {
  const [photos, setPhotos] = useState<FotoShape[]>([])
  const [files, setFiles] = useState<ArquivoAluno[]>([])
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
      const [latestPhotos, latestFiles] = await Promise.all([
        mediaApi.listPhotos(aluno.id),
        mediaApi.listFiles(aluno.id),
      ])
      setPhotos(latestPhotos)
      setFiles(latestFiles)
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
    setUploading(true)
    try {
      await mediaApi.uploadPhoto({
        uri: asset.uri,
        fileName: asset.fileName || asset.uri.split("/").pop() || "shape.jpg",
        mimeType: asset.mimeType || "image/jpeg",
        description: description.trim() || undefined,
      })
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

  if (loading && photos.length === 0 && files.length === 0) {
    return (
      <StatusView
        loading
        title="Carregando mídias"
        description="Buscando suas fotos de shape e os arquivos enviados pelo professor."
      />
    )
  }

  if (error && photos.length === 0 && files.length === 0) {
    return (
      <StatusView
        title="Não foi possível carregar a mídia"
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
        eyebrow="Mídia"
        title="Seu acervo de acompanhamento"
        subtitle="Fotos de shape e arquivos do professor ficam centralizados aqui."
      >
        <View style={styles.metricGrid}>
          <AppMetricCard
            label="Fotos"
            value={String(photos.length)}
            helper="Registros enviados por você"
            tone="accent"
            style={styles.halfMetric}
          />
          <AppMetricCard
            label="Arquivos"
            value={String(files.length)}
            helper="Materiais recebidos"
            tone="accent"
            style={styles.halfMetric}
          />
        </View>
      </AppCard>

      <AppCard title="Enviar nova foto" subtitle="Escolha a origem e descreva o contexto do registro">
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

      <AppCard title="Arquivos recebidos" subtitle="Treinos e dietas enviados no site aparecem aqui">
        {files.length > 0 ? (
          files.map((file) => (
            <View key={file.id} style={styles.fileCard}>
              <AppBadge
                label={file.tipo === "TREINO" ? "Treino" : "Dieta"}
                variant={file.tipo === "TREINO" ? "accent" : "warning"}
              />
              <Text style={styles.fileTitle}>{file.titulo}</Text>
              <Text style={styles.fileMeta}>{formatDateTime(file.createdAt)}</Text>
              <Text style={styles.fileMeta}>{file.descricao || "Sem descrição"}</Text>
              <AppButton
                title="Abrir arquivo"
                description="Abrir link externo"
                compact
                variant="secondary"
                icon={<Ionicons name="open-outline" size={16} color={colors.textSoft} />}
                onPress={() => {
                  void Linking.openURL(file.url)
                }}
              />
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>Nenhum arquivo disponível até o momento.</Text>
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
  halfMetric: {
    width: "48%",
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
  fileCard: {
    backgroundColor: colors.backgroundSoft,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  fileTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900",
    marginTop: spacing.sm,
    marginBottom: 6,
  },
  fileMeta: {
    color: colors.textMuted,
    marginBottom: 6,
    lineHeight: 18,
  },
  emptyText: {
    color: colors.textMuted,
    lineHeight: 20,
  },
})
