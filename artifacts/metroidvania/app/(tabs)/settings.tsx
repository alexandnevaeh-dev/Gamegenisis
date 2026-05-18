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
  const [customKeys, setCustomKeys] = useState<Record<string, string>>({});
  const [editedKeyFields, setEditedKeyFields] = useState<Set<string>>(new Set());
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

  useEffect(() => {
    if (config?.customKeys) {
      // Hydrate any non-edited fields from server (which returns masked values
      // like "••••abcd" for secrets and full strings for base URLs).
      setCustomKeys((prev) => {
        const next = { ...prev };
        for (const [k, v] of Object.entries(
          config.customKeys as Record<string, string>,
        )) {
          if (!editedKeyFields.has(k)) next[k] = v;
        }
        return next;
      });
    }
  }, [config, editedKeyFields]);

  function setProviderKey(field: string, value: string) {
    setEditedKeyFields((prev) => {
      const next = new Set(prev);
      next.add(field);
      return next;
    });
    setCustomKeys((prev) => ({ ...prev, [field]: value }));
    setSaved(false);
  }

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
    // Only send fields the user actually edited. The backend treats the mask
    // ("••••...") as "unchanged" and empty string as "delete this key".
    const editedKeys: Record<string, string> = {};
    editedKeyFields.forEach((field) => {
      editedKeys[field] = (customKeys[field] ?? "").trim();
    });
    saveMutation.mutate(
      { data: { assignments: currentAssignments, customKeys: editedKeys } },
      {
        onSuccess: () => {
          setSaved(true);
          setEditedKeyFields(new Set());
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
            API Keys (BYOK)
          </Text>
          <Text style={[styles.sectionSub, { color: colors.mutedForeground }]}>
            Optional. Add your own keys to unlock GPT, Gemini, OpenRouter models, or to point Claude at a different endpoint. Leave blank to keep using the Replit-managed Anthropic models.
          </Text>

          {[
            { field: "anthropic", label: "Anthropic API Key", placeholder: "sk-ant-..." },
            { field: "anthropicBaseUrl", label: "Anthropic Base URL (optional)", placeholder: "https://api.anthropic.com" },
            { field: "openai", label: "OpenAI API Key", placeholder: "sk-..." },
            { field: "gemini", label: "Google Gemini API Key", placeholder: "AIza..." },
            { field: "openrouter", label: "OpenRouter API Key", placeholder: "sk-or-..." },
          ].map(({ field, label, placeholder }) => {
            const value = customKeys[field] ?? "";
            const isSecret = !field.endsWith("BaseUrl");
            return (
              <View key={field} style={styles.keyRow}>
                <Text style={[styles.keyLabel, { color: colors.mutedForeground }]}>{label}</Text>
                <TextInput
                  value={value}
                  onChangeText={(t) => setProviderKey(field, t)}
                  placeholder={placeholder}
                  placeholderTextColor={colors.mutedForeground}
                  autoCapitalize="none"
                  autoCorrect={false}
                  secureTextEntry={isSecret && value.length > 0}
                  keyboardType={field.endsWith("BaseUrl") ? "url" : "default"}
                  style={[
                    styles.apiInput,
                    {
                      backgroundColor: colors.input,
                      borderColor: value ? colors.primary : colors.border,
                      color: colors.foreground,
                    },
                  ]}
                />
              </View>
            );
          })}
          <Text style={[styles.keyHint, { color: colors.mutedForeground }]}>
            Keys are stored in your project database and sent only to the selected provider during generation. Click Save Configuration below to apply.
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Model Assignments
          </Text>
          <Text style={[styles.sectionSub, { color: colors.mutedForeground }]}>
            Choose which AI model handles each generation task. Models marked (BYOK) require an API key above.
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
                  {(models ?? []).map((m) => {
                    const isSelected = currentModel === m.id;
                    const providerKeySet = !!(customKeys[m.provider]?.trim());
                    const isLocked = m.requiresKey && !providerKeySet;
                    const display = m.name
                      .replace(/\s*\(BYOK\)\s*$/, "")
                      .replace(/^Claude\s+/, "");
                    return (
                      <Pressable
                        key={m.id}
                        onPress={() => setStageModel(stage.id, m.id)}
                        style={[
                          styles.modelChip,
                          {
                            backgroundColor: isSelected
                              ? colors.primary + "33"
                              : colors.secondary,
                            borderColor: isSelected ? colors.primary : colors.border,
                            opacity: isLocked && !isSelected ? 0.55 : 1,
                          },
                        ]}
                      >
                        {isLocked && (
                          <Feather
                            name="lock"
                            size={10}
                            color={isSelected ? colors.primary : colors.mutedForeground}
                          />
                        )}
                        <Text
                          style={[
                            styles.modelChipText,
                            {
                              color: isSelected
                                ? colors.primary
                                : colors.mutedForeground,
                            },
                          ]}
                        >
                          {display}
                        </Text>
                        {m.requiresKey && (
                          <View
                            style={[
                              styles.byokBadge,
                              {
                                backgroundColor: providerKeySet
                                  ? colors.accent + "33"
                                  : colors.border,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.byokBadgeText,
                                {
                                  color: providerKeySet
                                    ? colors.accent
                                    : colors.mutedForeground,
                                },
                              ]}
                            >
                              {m.provider.toUpperCase()}
                            </Text>
                          </View>
                        )}
                      </Pressable>
                    );
                  })}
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
                Anthropic Claude (Sonnet/Opus/Haiku) via Replit managed proxy — no key required, billed to your Replit credits. Other providers (OpenAI, Gemini, OpenRouter) unlock when you add an API key above.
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
            ["AI Models", "Claude, GPT, Gemini, OpenRouter"],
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
  keyRow: { gap: 6 },
  keyLabel: { fontSize: 12, fontWeight: "600" },
  keyHint: { fontSize: 11, lineHeight: 16, fontStyle: "italic" },
  stageRow: {
    borderTopWidth: 1,
    paddingTop: 12,
    gap: 8,
  },
  stageLabel: { fontSize: 13, fontWeight: "600" },
  modelChips: { gap: 8, paddingRight: 4 },
  modelChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1.5,
  },
  modelChipText: { fontSize: 12, fontWeight: "600" },
  byokBadge: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  byokBadgeText: { fontSize: 9, fontWeight: "800", letterSpacing: 0.5 },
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
