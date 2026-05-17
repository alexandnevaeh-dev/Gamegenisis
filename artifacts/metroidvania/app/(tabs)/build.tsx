import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  useListExports,
  useCreateExport,
} from "@workspace/api-client-react";
import { EmptyState } from "@/components/EmptyState";
import { useColors } from "@/hooks/useColors";
import { useProject } from "@/state/projectStore";

const BUILD_TYPES = [
  {
    id: "apk",
    label: "APK",
    desc: "Direct install on Android device or emulator",
    icon: "smartphone",
  },
  {
    id: "aab",
    label: "AAB",
    desc: "Android App Bundle for Google Play Store",
    icon: "package",
  },
];

const STATUS_COLORS: Record<string, string> = {
  queued: "#f59e0b",
  building: "#06d6d0",
  complete: "#22c55e",
  failed: "#ef4444",
};

export default function BuildScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { currentProjectId } = useProject();
  const [selectedType, setSelectedType] = useState<"apk" | "aab">("apk");
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 + 84 : insets.bottom + 80;

  const { data: exports, refetch } = useListExports(currentProjectId ?? "", {
    query: { enabled: !!currentProjectId, refetchInterval: 5000 } as any,
  });

  const createMutation = useCreateExport();

  function handleStartBuild() {
    if (!currentProjectId) return;
    createMutation.mutate(
      {
        projectId: currentProjectId,
        data: { buildType: selectedType, appVersion: "1.0.0" },
      },
      { onSuccess: () => refetch() },
    );
  }

  if (!currentProjectId) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <View style={{ height: topPad }} />
        <EmptyState
          icon="package"
          title="No project selected"
          subtitle="Select a project from the Projects tab to export to Android"
        />
      </View>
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
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          Export to Android
        </Text>
        <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
          Build APK or AAB via Expo EAS
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: bottomPad, gap: 16 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Build Type
          </Text>
          <View style={styles.buildTypes}>
            {BUILD_TYPES.map((bt) => (
              <Pressable
                key={bt.id}
                onPress={() => setSelectedType(bt.id as "apk" | "aab")}
                style={[
                  styles.buildTypeCard,
                  {
                    backgroundColor:
                      selectedType === bt.id ? colors.primary + "22" : colors.secondary,
                    borderColor:
                      selectedType === bt.id ? colors.primary : colors.border,
                  },
                ]}
              >
                <Feather
                  name={bt.icon as any}
                  size={20}
                  color={selectedType === bt.id ? colors.primary : colors.mutedForeground}
                />
                <Text
                  style={[
                    styles.buildTypeLabel,
                    { color: selectedType === bt.id ? colors.primary : colors.foreground },
                  ]}
                >
                  {bt.label}
                </Text>
                <Text style={[styles.buildTypeDesc, { color: colors.mutedForeground }]}>
                  {bt.desc}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            onPress={handleStartBuild}
            disabled={createMutation.isPending}
            style={({ pressed }) => [
              styles.buildBtn,
              {
                backgroundColor: createMutation.isPending ? colors.secondary : colors.primary,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Feather
              name="package"
              size={16}
              color="#fff"
            />
            <Text style={styles.buildBtnText}>
              {createMutation.isPending
                ? "Starting build..."
                : `Build ${selectedType.toUpperCase()}`}
            </Text>
          </Pressable>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            EAS Setup Guide
          </Text>
          {[
            { step: "1", text: "Install EAS CLI: npm install -g eas-cli" },
            { step: "2", text: "Login: eas login (requires Expo account)" },
            { step: "3", text: "Configure: eas build:configure" },
            { step: "4", text: "Build APK: eas build --platform android --profile apk" },
            { step: "5", text: "Download and install the generated APK" },
          ].map((item) => (
            <View key={item.step} style={styles.stepRow}>
              <View style={[styles.stepBadge, { backgroundColor: colors.primary }]}>
                <Text style={styles.stepNum}>{item.step}</Text>
              </View>
              <Text style={[styles.stepText, { color: colors.secondaryForeground }]}>
                {item.text}
              </Text>
            </View>
          ))}
        </View>

        {exports && exports.length > 0 && (
          <View>
            <Text style={[styles.sectionTitle, { color: colors.foreground, marginBottom: 10 }]}>
              Build History
            </Text>
            {exports.map((exp) => (
              <View
                key={exp.id}
                style={[styles.exportCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <View style={styles.exportHeader}>
                  <View
                    style={[
                      styles.typeBadge,
                      { backgroundColor: colors.secondary },
                    ]}
                  >
                    <Text style={[styles.typeBadgeText, { color: colors.accent }]}>
                      {exp.buildType.toUpperCase()}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.exportStatus,
                      { color: STATUS_COLORS[exp.status] ?? colors.mutedForeground },
                    ]}
                  >
                    {exp.status.toUpperCase()}
                  </Text>
                </View>
                {exp.logs ? (
                  <View style={[styles.logsBox, { backgroundColor: "#0a0a12" }]}>
                    <Text
                      style={[styles.logsText, { color: "#a0a0c0" }]}
                      numberOfLines={4}
                    >
                      {exp.logs}
                    </Text>
                  </View>
                ) : null}
                <Text style={[styles.exportDate, { color: colors.mutedForeground }]}>
                  {new Date(exp.createdAt).toLocaleString()}
                </Text>
              </View>
            ))}
          </View>
        )}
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
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  buildTypes: { flexDirection: "row", gap: 10 },
  buildTypeCard: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1.5,
    padding: 14,
    alignItems: "center",
    gap: 8,
  },
  buildTypeLabel: { fontSize: 16, fontWeight: "800" },
  buildTypeDesc: { fontSize: 11, textAlign: "center", lineHeight: 16 },
  buildBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 11,
  },
  buildBtnText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  stepRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  stepNum: { color: "#fff", fontSize: 11, fontWeight: "700" },
  stepText: { flex: 1, fontSize: 13, lineHeight: 20, paddingTop: 3 },
  exportCard: { borderRadius: 10, borderWidth: 1, padding: 14, gap: 10, marginBottom: 10 },
  exportHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  typeBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  typeBadgeText: { fontSize: 12, fontWeight: "700" },
  exportStatus: { fontSize: 12, fontWeight: "700" },
  logsBox: { borderRadius: 8, padding: 10 },
  logsText: { fontSize: 11, fontFamily: "monospace", lineHeight: 18 },
  exportDate: { fontSize: 11 },
});
