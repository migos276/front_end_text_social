import React, { useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Music2, X } from "lucide-react-native";
import { COLORS, TYPOGRAPHY, SPACING, BORDER_RADIUS } from "../theme";
import { postService } from "../services";
import { emitPostCreated } from "../utils/postEvents";

const GENRES = ["Horreur", "Drôle", "Histoire", "Pensée", "Poésie"];
const BACKGROUND_COLORS = [
  "#1A1A1A",
  "#2B1D52",
  "#0F4C5C",
  "#5C2A2A",
  "#3E4A1F",
  "#243B53",
  "#4A2F1B",
  "#3B1F3B",
];

const CreatePostScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const [content, setContent] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("Pensée");
  const [selectedBackgroundColor, setSelectedBackgroundColor] = useState(
    BACKGROUND_COLORS[0],
  );
  const [audioAsset, setAudioAsset] = useState(null);
  const [tags, setTags] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handlePickAudio = async () => {
    try {
      const DocumentPicker = await import("expo-document-picker");
      const { Audio } = await import("expo-av");
      const result = await DocumentPicker.getDocumentAsync({
        type: ["audio/*"],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets?.[0]) {
        return;
      }

      const asset = result.assets[0];
      let durationMs = 0;

      try {
        const { sound, status } = await Audio.Sound.createAsync(
          { uri: asset.uri },
          { shouldPlay: false },
        );
        durationMs = status?.isLoaded ? status.durationMillis || 0 : 0;
        await sound.unloadAsync();
      } catch {
        durationMs = 0;
      }

      setAudioAsset({
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType,
        size: asset.size,
        durationMs,
      });
    } catch (pickError) {
      Alert.alert(
        "Erreur",
        pickError instanceof Error
          ? pickError.message
          : "Impossible de selectionner le fichier audio.",
      );
    }
  };

  const handlePublish = async () => {
    if (!content.trim()) return;
    setLoading(true);
    setError("");
    try {
      const createdPost = await postService.createPost({
        content,
        genre: selectedGenre,
        background_color: selectedBackgroundColor,
        audioAsset,
        tags: tags
          .split(",")
          .map((tag) => tag.trim().toLowerCase())
          .filter(Boolean),
      });
      emitPostCreated(createdPost);
      navigation.goBack();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Erreur de publication",
      );
      console.error("Erreur handlePublish:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === "ios" ? insets.top : 0}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <X color={COLORS.text} size={24} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>TEXT</Text>
            <View style={{ width: 24 }} />
          </View>

          <View style={styles.genreContainer}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {GENRES.map((genre) => (
                <TouchableOpacity
                  key={genre}
                  style={[
                    styles.genreTag,
                    selectedGenre === genre && styles.genreTagSelected,
                  ]}
                  onPress={() => setSelectedGenre(genre)}
                >
                  <Text
                    style={[
                      styles.genreText,
                      selectedGenre === genre && styles.genreTextSelected,
                    ]}
                  >
                    {genre}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View
            style={[
              styles.inputContainer,
              { backgroundColor: selectedBackgroundColor },
            ]}
          >
            <TextInput
              style={styles.input}
              placeholder="Écrivez votre texte..."
              placeholderTextColor={COLORS.textSecondary}
              multiline
              value={content}
              onChangeText={setContent}
              maxLength={280}
              autoFocus
              textAlignVertical="top"
            />
            <TextInput
              style={styles.tagsInput}
              placeholder="Tags separes par des virgules: amour, nuit, poesie"
              placeholderTextColor={COLORS.textSecondary}
              value={tags}
              onChangeText={setTags}
              autoCapitalize="none"
            />
            <Text style={styles.counter}>{content.length}/280</Text>
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
          </View>

          <View style={styles.audioSection}>
            <Text style={styles.colorSectionTitle}>Musique</Text>
            <TouchableOpacity
              style={styles.audioPicker}
              onPress={handlePickAudio}
              activeOpacity={0.85}
            >
              <View style={styles.audioPickerLeft}>
                <Music2 color={COLORS.text} size={18} />
                <View style={styles.audioPickerText}>
                  <Text style={styles.audioPickerTitle}>
                    {audioAsset?.name || "Ajouter une musique"}
                  </Text>
                  <Text style={styles.audioPickerSubtitle}>
                    {audioAsset
                      ? `Le son sera lu dans le feed${audioAsset.durationMs ? ` • ${Math.floor(audioAsset.durationMs / 60000)}:${String(Math.floor((audioAsset.durationMs % 60000) / 1000)).padStart(2, "0")}` : ""}`
                      : "MP3, WAV, M4A..."}
                  </Text>
                </View>
              </View>
              {audioAsset ? (
                <TouchableOpacity onPress={() => setAudioAsset(null)}>
                  <X color={COLORS.textSecondary} size={18} />
                </TouchableOpacity>
              ) : null}
            </TouchableOpacity>
          </View>

          <View style={styles.colorSection}>
            <Text style={styles.colorSectionTitle}>Arrière-plan</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {BACKGROUND_COLORS.map((color) => {
                const isSelected = selectedBackgroundColor === color;

                return (
                  <TouchableOpacity
                    key={color}
                    style={[
                      styles.colorOption,
                      { backgroundColor: color },
                      isSelected && styles.colorOptionSelected,
                    ]}
                    onPress={() => setSelectedBackgroundColor(color)}
                    activeOpacity={0.85}
                  />
                );
              })}
            </ScrollView>
          </View>

          <View style={styles.footer}>
            <TouchableOpacity
              style={[
                styles.publishButton,
                !content.trim() && styles.publishButtonDisabled,
              ]}
              onPress={handlePublish}
              disabled={loading || !content.trim()}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.accentText} />
              ) : (
                <Text style={styles.publishButtonText}>Publier</Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: SPACING.md,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: SPACING.md,
    height: 60,
  },
  headerTitle: {
    ...TYPOGRAPHY.logo,
    fontSize: 20,
    letterSpacing: 2,
  },
  genreContainer: {
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  genreTag: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: SPACING.sm,
    backgroundColor: COLORS.surface,
  },
  genreTagSelected: {
    backgroundColor: COLORS.text,
    borderColor: COLORS.text,
  },
  genreText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: "600",
  },
  genreTextSelected: {
    color: COLORS.background,
  },
  inputContainer: {
    flex: 1,
    padding: SPACING.lg,
    margin: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  input: {
    flex: 1,
    color: COLORS.text,
    fontSize: 24,
    textAlignVertical: "top",
  },
  counter: {
    alignSelf: "flex-end",
    color: COLORS.textSecondary,
    fontSize: 14,
    marginTop: SPACING.sm,
  },
  tagsInput: {
    color: COLORS.text,
    fontSize: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginTop: SPACING.md,
  },
  errorText: {
    color: COLORS.error,
    fontSize: 12,
    marginTop: SPACING.sm,
    textAlign: "center",
  },
  colorSection: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.md,
  },
  audioSection: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.md,
  },
  audioPicker: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
  },
  audioPickerLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  audioPickerText: {
    marginLeft: SPACING.sm,
    flex: 1,
  },
  audioPickerTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "700",
  },
  audioPickerSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  colorSectionTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "700",
    marginBottom: SPACING.sm,
  },
  colorOption: {
    width: 42,
    height: 42,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
    borderWidth: 2,
    borderColor: "transparent",
  },
  colorOptionSelected: {
    borderColor: COLORS.text,
  },
  footer: {
    padding: SPACING.md,
    paddingTop: 0,
  },
  publishButton: {
    backgroundColor: COLORS.accent,
    height: 56,
    borderRadius: BORDER_RADIUS.full,
    justifyContent: "center",
    alignItems: "center",
  },
  publishButtonDisabled: {
    opacity: 0.5,
  },
  publishButtonText: {
    color: COLORS.accentText,
    fontSize: 18,
    fontWeight: "700",
  },
});

export default CreatePostScreen;
