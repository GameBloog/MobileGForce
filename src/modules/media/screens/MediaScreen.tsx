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
import * as ImagePicker from "expo-image-picker"
import { alunoApi } from "../../aluno/api"
import { mediaApi } from "../api"
import { AppButton } from "../../../shared/components/AppButton"
import { AppCard } from "../../../shared/components/AppCard"
import { AppInput } from "../../../shared/components/AppInput"
import { StatusView } from "../../../shared/components/StatusView"
import type { ArquivoAluno, FotoShape } from "../../../shared/contracts/types"
import type { AppTab } from "../../../app/types"
import { colors } from "../../../shared/theme/tokens"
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
          tintColor={colors.primary}
        />
      }
    >
      <AppCard title="Minhas fotos de shape" subtitle="Você pode enviar e apagar suas próprias fotos">
        <AppInput
          label="Descrição da próxima foto"
          value={description}
          onChangeText={setDescription}
          placeholder="Ex.: evolução março, frente relaxada"
        />
        <AppButton
          title="Escolher da galeria"
          onPress={() => {
            void handlePickImage()
          }}
          loading={uploading}
        />
        <AppButton
          title="Usar câmera"
          variant="secondary"
          onPress={() => {
            void handleTakePhoto()
          }}
          loading={uploading}
        />

        {photos.length > 0 ? (
          photos.map((photo) => (
            <View key={photo.id} style={styles.photoCard}>
              <Image source={{ uri: photo.url }} style={styles.photo} />
              <Text style={styles.photoDescription}>{photo.descricao || "Sem descrição"}</Text>
              <Text style={styles.photoMeta}>{formatDateTime(photo.createdAt)}</Text>
              <AppButton
                title="Excluir foto"
                compact
                variant="danger"
                onPress={() => handleDeletePhoto(photo.id)}
              />
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>Nenhuma foto enviada ainda.</Text>
        )}
      </AppCard>

      <AppCard title="Arquivos recebidos" subtitle="Treinos e dietas enviados no site aparecem aqui">
        {files.length > 0 ? (
          files.map((file) => (
            <View key={file.id} style={styles.fileCard}>
              <Text style={styles.fileTitle}>{file.titulo}</Text>
              <Text style={styles.fileMeta}>
                {file.tipo} • {formatDateTime(file.createdAt)}
              </Text>
              <Text style={styles.fileMeta}>{file.descricao || "Sem descrição"}</Text>
              <AppButton
                title="Abrir arquivo"
                compact
                variant="secondary"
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

      <AppButton title="Voltar ao dashboard" variant="ghost" onPress={() => onNavigate("dashboard")} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 36,
  },
  photoCard: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 14,
    marginTop: 14,
  },
  photo: {
    width: "100%",
    aspectRatio: 4 / 5,
    borderRadius: 18,
    marginBottom: 10,
    backgroundColor: colors.backgroundSoft,
  },
  photoDescription: {
    color: colors.text,
    fontWeight: "700",
    marginBottom: 4,
  },
  photoMeta: {
    color: colors.textMuted,
    marginBottom: 10,
  },
  fileCard: {
    backgroundColor: colors.backgroundSoft,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 12,
  },
  fileTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 4,
  },
  fileMeta: {
    color: colors.textMuted,
    marginBottom: 6,
    lineHeight: 18,
  },
  emptyText: {
    color: colors.textMuted,
  },
})
