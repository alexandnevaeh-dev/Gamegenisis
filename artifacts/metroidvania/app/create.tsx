import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import {
  useCreateProject,
  getListProjectsQueryKey,
} from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { useProject } from "@/state/projectStore";

const ART_STYLES = ["Pixel Art", "Hand-drawn", "Vector", "Dark Fantasy", "Sci-Fi", "Retro"];
const TONES = ["Dark", "Epic", "Mysterious", "Whimsical", "Horror", "Action"];
const DIFFICULTIES = [
  { id: "casual", label: "Casual" },
  { id: "normal", label: "Normal" },
  { id: "hard", label: "Hard" },
  { id: "hardcore", label: "Hardcore" },
];

export default function CreateScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { setCurrentProjectId } = useProject();
  const queryClient = useQueryClient();
  const createMutation = useCreateProject();

  const [name, setName] = useState("");
  const [theme, setTheme] = useState("");
  const [artStyle, setArtStyle] = useState("Pixel Art");
  const [tone, setTone] = useState("Dark");
  const [difficulty, setDifficulty] = useState<"casual" | "normal" | "hard" | "hardcore">("normal");
  const [inspiration, setInspiration] = useState("");
  const [mechanics, setMechanics] = useState("");

  const canCreate = name.trim().length > 0 && theme.trim().length > 0;

  function handleCreate() {
    if (!canCreate) return;
    createMutation.mutate(
      {
        data: {
          name: name.trim(),
          theme: theme.trim(),
          artStyle,
          tone,
          difficulty,
          inspiration: inspiration.trim() || undefined,
          preferredMechanics: mechanics.trim() || undefined,
        },
      },
      {
        onSuccess: async (project) => {
          await queryClient.invalidateQueries({ queryKey: getListProjectsQueryKey() });
          setCurrentProjectId(project.id);
          router.replace("/(tabs)/studio");
        },
        onError: (err: unknown) => {
          const msg =
            err instanceof Error ? err.message : "Failed to create the project. Check your network and API URL in Settings.";
          Alert.alert("Could not create game", msg);
        },
      },
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View
        style={[
          styles.header,
          {
            paddingTop: (Platform.OS === "web" ? 67 : insets.top) + 10,
            backgroundColor: colors.card,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Pressable onPress={() => router.back()} style={styles.closeBtn}>
          <Feather name="x" size={22} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          New Game
        </Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 20, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.foreground }]}>
            Game Name <Text style={{ color: colors.destructive }}>*</Text>
          </Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g. Dark Knight Chronicles"
            placeholderTextColor={colors.mutedForeground}
            style={[
              styles.input,
              { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground },
            ]}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.foreground }]}>
            Theme / Setting <Text style={{ color: colors.destructive }}>*</Text>
          </Text>
          <TextInput
            value={theme}
            onChangeText={setTheme}
            placeholder="e.g. Underwater ancient ruins with dark magic"
            placeholderTextColor={colors.mutedForeground}
            style={[
              styles.input,
              styles.inputMulti,
              { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground },
            ]}
            multiline
            numberOfLines={3}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Art Style</Text>
          <View style={styles.chips}>
            {ART_STYLES.map((s) => (
              <Pressable
                key={s}
                onPress={() => setArtStyle(s)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: artStyle === s ? colors.primary : colors.secondary,
                    borderColor: artStyle === s ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: artStyle === s ? "#fff" : colors.secondaryForeground },
                  ]}
                >
                  {s}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Tone</Text>
          <View style={styles.chips}>
            {TONES.map((t) => (
              <Pressable
                key={t}
                onPress={() => setTone(t)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: tone === t ? colors.accent : colors.secondary,
                    borderColor: tone === t ? colors.accent : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: tone === t ? colors.accentForeground : colors.secondaryForeground },
                  ]}
                >
                  {t}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Difficulty</Text>
          <View style={styles.chips}>
            {DIFFICULTIES.map((d) => (
              <Pressable
                key={d.id}
                onPress={() => setDifficulty(d.id as any)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: difficulty === d.id ? colors.primary : colors.secondary,
                    borderColor: difficulty === d.id ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: difficulty === d.id ? "#fff" : colors.secondaryForeground },
                  ]}
                >
                  {d.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.foreground }]}>
            Inspiration (optional)
          </Text>
          <TextInput
            value={inspiration}
            onChangeText={setInspiration}
            placeholder="e.g. Hollow Knight, Metroid, Dark Souls"
            placeholderTextColor={colors.mutedForeground}
            style={[
              styles.input,
              { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground },
            ]}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.foreground }]}>
            Preferred Mechanics (optional)
          </Text>
          <TextInput
            value={mechanics}
            onChangeText={setMechanics}
            placeholder="e.g. Wall jump, grappling hook, time rewind"
            placeholderTextColor={colors.mutedForeground}
            style={[
              styles.input,
              { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground },
            ]}
          />
        </View>

        <Pressable
          onPress={handleCreate}
          disabled={!canCreate || createMutation.isPending}
          style={({ pressed }) => [
            styles.createBtn,
            {
              backgroundColor:
                !canCreate || createMutation.isPending
                  ? colors.secondary
                  : colors.primary,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Feather
            name="zap"
            size={18}
            color={!canCreate || createMutation.isPending ? colors.mutedForeground : "#fff"}
          />
          <Text
            style={[
              styles.createBtnText,
              {
                color:
                  !canCreate || createMutation.isPending ? colors.mutedForeground : "#fff",
              },
            ]}
          >
            {createMutation.isPending ? "Creating..." : "Create Game"}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 18, fontWeight: "800" },
  closeBtn: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  fieldGroup: { gap: 8 },
  fieldLabel: { fontSize: 14, fontWeight: "600" },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  inputMulti: { height: 80, textAlignVertical: "top", paddingTop: 12 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  chipText: { fontSize: 13, fontWeight: "600" },
  createBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 15,
    borderRadius: 12,
    marginTop: 8,
  },
  createBtnText: { fontSize: 16, fontWeight: "800" },
});
