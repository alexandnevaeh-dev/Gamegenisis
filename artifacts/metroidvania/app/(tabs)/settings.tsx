import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useState, useEffect, useCallback } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  useListModels,
  useGetModelConfig,
  useSaveModelConfig,
  setBaseUrl,
} from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { STAGES } from "@/state/projectStore";

export const API_URL_KEY = "metroidforge:apiUrl";

const DEFAULT_API_URL =
  process.env.EXPO_PUBLIC_DOMAIN && process.env.EXPO_PUBLIC_DOMAIN !== "undefined"
    ? `https://${process.env.EXPO_PUBLIC_DOMAIN}`
    : "";

const MODEL_ROLES = [
  { id: "planner", label: "Planner", desc: "Game bible & planning", stages: ["concept", "bible"] },
  { id: "narrative", label: "Narrative", desc: "Story, characters, dialogue", stages: ["story", "characters"] },
  { id: "world", label: "World", desc: "Biomes, rooms, progression", stages: ["world"] },
  { id: "code", label: "Code", desc: "Mechanics & prototype", stages: ["mechanics", "prototype"] },
  { id: "audio", label: "Audio", desc: "Music direction & SFX", stages: ["audio"] },
  { id: "assets", label: "Assets", desc: "Visual specs & art direction", stages: ["assets"] },
];

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 + 84 : insets.bottom + 80;

  const { data: models } = useListModels();
  const { data: config, refetch } = useGetModelConfig();
  const saveMutation = useSaveModelConfig();

  const [assignments, setAssignments] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  const [apiUrl, setApiUrl] = useState("");
  const [apiUrlSaved, setApiUrlSaved] = useState(false);
  const [apiUrlDraft, setApiUrlDraft] = useState("");

  useEffect(() => {
    AsyncStorage.getItem(API_URL_KEY).then((stored) => {
      const resolved = stored ?? DEFAULT_API_URL;
      setApiUrl(resolved);
      setApiUrlDraft(resolved);
    });
  }, []);

  const handleSaveApiUrl = useCallback(() => {
    const trimmed = apiUrlDraft.trim().replace(/\/+$/, "");
    setApiUrl(trimmed);
    if (trimmed) {
      setBaseUrl(trimmed);
      AsyncStorage.setItem(API_URL_KEY, trimmed);
    } else {
      setBaseUrl(null);
      AsyncStorage.removeItem(API_URL_KEY);
    }
    setApiUrlSaved(true);
    setTimeout(() => setApiUrlSaved(false), 2000);
  }, [apiUrlDraft]);

  const currentAssignments = Object.keys(assignments).length > 0
    ? assignments
    : (config?.assignments as Record<string, string> ?? {});

  function setStageModel(stageId: string, modelId: string) {
    setAssignments((prev) => ({ ...prev, [stageId]: modelId }));
    setSaved(false);
  }

  function handleSave() {
    saveMutation.mutate(
      { data: { assignments: currentAssignments } },
      {
        onSuccess: () => {
          setSaved(true);
          refetch();
          setTimeout(() => setSaved(false), 2000);
        },
      },
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          { paddingTop: topPad + 10, backgroundColor: colors.card, borderBottomColor: colors.border },
        ]}
      >
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Settings</Text>
        <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
          API & AI model configuration
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: bottomPad, gap: 16 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            API Server
          </Text>
          <Text style={[styles.sectionSub, { color: colors.mutedForeground }]}>
            The URL of your MetroidForge API server. Update this if you host your own backend or your Replit domain changes.
          </Text>

          <View style={styles.apiRow}>
            <TextInput
              value={apiUrlDraft}
              onChangeText={setApiUrlDraft}
              placeholder="https://your-domain.replit.dev"
              placeholderTextColor={colors.mutedForeground}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              style={[
                styles.apiInput,
                {
                  backgroundColor: colors.input,
                  borderColor: apiUrlDraft !== apiUrl ? colors.primary : colors.border,
                  color: colors.foreground,
                },
              ]}
            />
            <Pressable
              onPress={handleSaveApiUrl}
              style={({ pressed }) => [
                styles.apiSaveBtn,
                {
                  backgroundColor: apiUrlSaved ? colors.success : colors.primary,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Feather name={apiUrlSaved ? "check" : "save"} size={15} color="#fff" />
            </Pressable>
          </View>

          {apiUrl ? (
            <View style={[styles.apiStatus, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
              <Feather name="link" size={12} color={colors.accent} />
              <Text style={[styles.apiStatusText, { color: colors.mutedForeground }]} numberOfLines={1}>
                Active: {apiUrl}
              </Text>
            </View>
          ) : (
            <View style={[styles.apiStatus, { backgroundColor: colors.destructive + "22", borderColor: colors.destructive + "55" }]}>
              <Feather name="alert-circle" size={12} color={colors.destructive} />
              <Text style={[styles.apiStatusText, { color: colors.destructive }]}>
                No API URL set — game generation will not work
              </Text>
            </View>
          )}
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Model Assignments
          </Text>
          <Text style={[styles.sectionSub, { color: colors.mutedForeground }]}>
            Choose which AI model handles each generation task. All models use Replit AI Integrations — no API keys required.
          </Text>

          {STAGES.map((stage) => {
            const currentModel = currentAssignments[stage.id] ?? "claude-sonnet-4-6";
            return (
              <View key={stage.id} style={[styles.stageRow, { borderColor: colors.border }]}>
                <Text style={[styles.stageLabel, { color: colors.foreground }]}>
                  {stage.label}
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.modelChips}
                >
                  {(models ?? []).map((m) => (
                    <Pressable
                      key={m.id}
                      onPress={() => setStageModel(stage.id, m.id)}
                      style={[
                        styles.modelChip,
                        {
                          backgroundColor:
                            currentModel === m.id
                              ? colors.primary + "33"
                              : colors.secondary,
                          borderColor:
                            currentModel === m.id ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.modelChipText,
                          {
                            color:
                              currentModel === m.id
                                ? colors.primary
                                : colors.mutedForeground,
                          },
                        ]}
                      >
                        {m.name.replace("Claude ", "")}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            );
          })}

          <Pressable
            onPress={handleSave}
            disabled={saveMutation.isPending}
            style={({ pressed }) => [
              styles.saveBtn,
              {
                backgroundColor: saved ? colors.success : colors.primary,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Feather name={saved ? "check" : "save"} size={15} color="#fff" />
            <Text style={styles.saveBtnText}>
              {saved ? "Saved!" : saveMutation.isPending ? "Saving..." : "Save Configuration"}
            </Text>
          </Pressable>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            AI Provider
          </Text>
          <View style={[styles.providerInfo, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
            <Feather name="zap" size={18} color={colors.accent} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.providerName, { color: colors.foreground }]}>
                Replit AI Integrations
              </Text>
              <Text style={[styles.providerSub, { color: colors.mutedForeground }]}>
                Anthropic Claude models via Replit managed proxy. No API keys required. Billed to your Replit credits.
              </Text>
            </View>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>About</Text>
          {[
            ["App", "MetroidForge AI"],
            ["Version", "1.0.0"],
            ["Engine", "Phaser 3 (WebView)"],
            ["Export", "Expo EAS (APK/AAB)"],
            ["AI Models", "Claude Sonnet, Opus, Haiku"],
          ].map(([k, v]) => (
            <View key={k} style={[styles.aboutRow, { borderColor: colors.border }]}>
              <Text style={[styles.aboutKey, { color: colors.mutedForeground }]}>{k}</Text>
              <Text style={[styles.aboutVal, { color: colors.foreground }]}>{v}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 20, fontWeight: "800" },
  headerSub: { fontSize: 12, marginTop: 3 },
  card: { borderRadius: 12, borderWidth: 1, padding: 16, gap: 14 },
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  sectionSub: { fontSize: 13, lineHeight: 20 },
  apiRow: { flexDirection: "row", gap: 10, alignItems: "center" },
  apiInput: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 13,
  },
  apiSaveBtn: {
    width: 42,
    height: 42,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  apiStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  apiStatusText: { fontSize: 12, flex: 1 },
  stageRow: {
    borderTopWidth: 1,
    paddingTop: 12,
    gap: 8,
  },
  stageLabel: { fontSize: 13, fontWeight: "600" },
  modelChips: { gap: 8, paddingRight: 4 },
  modelChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1.5,
  },
  modelChipText: { fontSize: 12, fontWeight: "600" },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 11,
    marginTop: 4,
  },
  saveBtnText: { color: "#fff", fontSize: 14, fontWeight: "700" },
  providerInfo: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
  },
  providerName: { fontSize: 14, fontWeight: "700", marginBottom: 4 },
  providerSub: { fontSize: 12, lineHeight: 18 },
  aboutRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  aboutKey: { fontSize: 13 },
  aboutVal: { fontSize: 13, fontWeight: "600" },
});
