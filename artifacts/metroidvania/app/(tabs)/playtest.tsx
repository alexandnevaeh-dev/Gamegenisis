import { Feather } from "@expo/vector-icons";
import React, { useMemo } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useGetStageOutput } from "@workspace/api-client-react";
import { EmptyState } from "@/components/EmptyState";
import { useColors } from "@/hooks/useColors";
import { useProject } from "@/state/projectStore";
import { buildGameHTML } from "@/lib/gameEngine";

let WebView: React.ComponentType<{
  source: { html: string };
  style?: any;
  javaScriptEnabled?: boolean;
  scrollEnabled?: boolean;
  bounces?: boolean;
}> | null = null;

try {
  WebView = require("react-native-webview").WebView;
} catch {
  WebView = null;
}

export default function PlaytestScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { currentProjectId } = useProject();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  // Tab bar is position:absolute, so reserve space at the bottom or the in-game
  // control buttons (joypad / jump / shoot) end up hidden behind it.
  const tabBarHeight = Platform.OS === "ios" ? 49 : 56;
  const bottomPad = insets.bottom + tabBarHeight;

  const { data: protoOutput } = useGetStageOutput(
    currentProjectId ?? "",
    "prototype",
    { query: { enabled: !!currentProjectId } as any },
  );

  const gameHtml = useMemo(() => {
    const proto = protoOutput?.content as Record<string, unknown> | null | undefined;
    return buildGameHTML(proto ?? undefined);
  }, [protoOutput]);

  if (!currentProjectId) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <View style={{ height: topPad }} />
        <EmptyState
          icon="play-circle"
          title="No project selected"
          subtitle="Select a project from the Projects tab to start playtesting"
        />
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: "#0d0d2b" }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: topPad + 8,
            backgroundColor: "#13131f",
            borderBottomColor: "#1e1e3a",
          },
        ]}
      >
        <Text style={[styles.headerTitle, { color: "#e8e8f0" }]}>
          Playtest
        </Text>
        <View style={styles.headerRight}>
          <View style={[styles.liveTag, { backgroundColor: "#22c55e33", borderColor: "#22c55e" }]}>
            <View style={styles.liveDot} />
            <Text style={[styles.liveText, { color: "#22c55e" }]}>LIVE</Text>
          </View>
          {protoOutput?.status !== "complete" && (
            <Text style={[styles.hint, { color: "#6060a0" }]}>
              Generate Prototype for custom config
            </Text>
          )}
        </View>
      </View>

      <View style={[styles.gameContainer, { paddingBottom: bottomPad }]}>
        {WebView ? (
          <WebView
            source={{ html: gameHtml }}
            style={styles.webview}
            javaScriptEnabled
            scrollEnabled={false}
            bounces={false}
          />
        ) : (
          <View style={[styles.webFallback, { backgroundColor: "#0d0d2b" }]}>
            <Text style={[styles.fallbackTitle, { color: "#e8e8f0" }]}>
              Game Preview
            </Text>
            <Text style={[styles.fallbackSub, { color: "#6060a0" }]}>
              WebView requires a native build. Use Expo Go with a development build or EAS APK to play the game.
            </Text>
            {protoOutput?.status === "complete" ? (
              <View style={[styles.protoInfo, { backgroundColor: "#13131f", borderColor: "#1e1e3a" }]}>
                <Feather name="check-circle" size={16} color="#22c55e" />
                <Text style={[styles.protoInfoText, { color: "#e8e8f0" }]}>
                  Prototype config ready. Export APK to play.
                </Text>
              </View>
            ) : (
              <View style={[styles.protoInfo, { backgroundColor: "#13131f", borderColor: "#1e1e3a" }]}>
                <Feather name="info" size={16} color="#7c3aed" />
                <Text style={[styles.protoInfoText, { color: "#e8e8f0" }]}>
                  Generate the Prototype stage in Studio to create your game config.
                </Text>
              </View>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 18, fontWeight: "800" },
  headerRight: { alignItems: "flex-end", gap: 4 },
  liveTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#22c55e" },
  liveText: { fontSize: 10, fontWeight: "700", letterSpacing: 0.5 },
  hint: { fontSize: 10 },
  gameContainer: { flex: 1 },
  webview: { flex: 1, backgroundColor: "#0d0d2b" },
  webFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 16,
  },
  fallbackTitle: { fontSize: 22, fontWeight: "700" },
  fallbackSub: { fontSize: 14, textAlign: "center", lineHeight: 22 },
  protoInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 8,
  },
  protoInfoText: { fontSize: 13, flex: 1, lineHeight: 18 },
});
