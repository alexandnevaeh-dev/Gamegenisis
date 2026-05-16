import { Feather } from "@expo/vector-icons";
import React, { useEffect, useRef } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";

interface StagePanelProps {
  stage: string;
  status: string | undefined;
  content: Record<string, unknown> | null | undefined;
  progress?: number;
  currentStep?: string | null;
  isGenerating: boolean;
  onGenerate: () => void;
  onRegenerate: () => void;
}

function renderValue(val: unknown, colors: ReturnType<typeof useColors>, depth = 0): React.ReactNode {
  if (val === null || val === undefined) return null;
  if (typeof val === "string") {
    return <Text style={[styles.strVal, { color: colors.foreground }]}>{val}</Text>;
  }
  if (typeof val === "number" || typeof val === "boolean") {
    return (
      <Text style={[styles.strVal, { color: colors.accent }]}>{String(val)}</Text>
    );
  }
  if (Array.isArray(val)) {
    return (
      <View style={{ gap: 4 }}>
        {val.map((item, i) => (
          <View key={i} style={[styles.listItem, { borderLeftColor: colors.primary }]}>
            {typeof item === "string" || typeof item === "number" ? (
              <Text style={[styles.strVal, { color: colors.secondaryForeground }]}>
                {String(item)}
              </Text>
            ) : (
              renderValue(item, colors, depth + 1)
            )}
          </View>
        ))}
      </View>
    );
  }
  if (typeof val === "object") {
    const obj = val as Record<string, unknown>;
    return (
      <View style={{ gap: 10 }}>
        {Object.entries(obj).map(([k, v]) => (
          <View key={k} style={{ gap: 4 }}>
            <Text style={[styles.subKey, { color: colors.accent }]}>
              {k.replace(/([A-Z])/g, " $1").trim()}
            </Text>
            {renderValue(v, colors, depth + 1)}
          </View>
        ))}
      </View>
    );
  }
  return null;
}

export function StagePanel({
  stage,
  status,
  content,
  progress,
  currentStep,
  isGenerating,
  onGenerate,
  onRegenerate,
}: StagePanelProps) {
  const colors = useColors();
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: progress ?? 0,
      duration: 500,
      useNativeDriver: false,
    }).start();
  }, [progress]);

  if (isGenerating || status === "generating") {
    return (
      <View style={[styles.centerBox, { flex: 1 }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.genLabel, { color: colors.foreground }]}>
          {currentStep ?? `Generating ${stage}...`}
        </Text>
        {progress !== undefined && (
          <View style={[styles.progressTrack, { backgroundColor: colors.secondary }]}>
            <Animated.View
              style={[
                styles.progressFill,
                {
                  backgroundColor: colors.primary,
                  width: progressAnim.interpolate({
                    inputRange: [0, 100],
                    outputRange: ["0%", "100%"],
                  }),
                },
              ]}
            />
          </View>
        )}
        <Text style={[styles.progressNum, { color: colors.mutedForeground }]}>
          {progress ?? 0}%
        </Text>
      </View>
    );
  }

  if (!content || status === "pending" || !status) {
    return (
      <View style={[styles.centerBox, { flex: 1 }]}>
        <View
          style={[
            styles.genIcon,
            { backgroundColor: colors.secondary, borderColor: colors.border },
          ]}
        >
          <Feather name="zap" size={28} color={colors.primary} />
        </View>
        <Text style={[styles.genTitle, { color: colors.foreground }]}>
          Ready to generate
        </Text>
        <Text style={[styles.genSub, { color: colors.mutedForeground }]}>
          AI will create the {stage} content based on your project settings
        </Text>
        <Pressable
          onPress={onGenerate}
          style={({ pressed }) => [
            styles.genBtn,
            { backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Feather name="zap" size={16} color="#fff" />
          <Text style={styles.genBtnText}>Generate {stage.charAt(0).toUpperCase() + stage.slice(1)}</Text>
        </Pressable>
      </View>
    );
  }

  if (status === "failed") {
    return (
      <View style={[styles.centerBox, { flex: 1 }]}>
        <Feather name="alert-circle" size={40} color={colors.destructive} />
        <Text style={[styles.genTitle, { color: colors.foreground }]}>Generation failed</Text>
        <Pressable
          onPress={onRegenerate}
          style={({ pressed }) => [
            styles.genBtn,
            { backgroundColor: colors.destructive, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Feather name="refresh-cw" size={16} color="#fff" />
          <Text style={styles.genBtnText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.contentHeader}>
        <View style={[styles.completeBadge, { backgroundColor: colors.success + "33", borderColor: colors.success }]}>
          <Feather name="check-circle" size={12} color={colors.success} />
          <Text style={[styles.completeText, { color: colors.success }]}>Generated</Text>
        </View>
        <Pressable
          onPress={onRegenerate}
          style={({ pressed }) => [
            styles.regenBtn,
            { borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Feather name="refresh-cw" size={13} color={colors.mutedForeground} />
          <Text style={[styles.regenText, { color: colors.mutedForeground }]}>Regenerate</Text>
        </Pressable>
      </View>

      {Object.entries(content).map(([key, val]) => (
        <View key={key} style={[styles.section, { borderColor: colors.border }]}>
          <Text style={[styles.sectionKey, { color: colors.primary }]}>
            {key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase())}
          </Text>
          {renderValue(val, colors)}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centerBox: {
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 16,
  },
  genIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  genTitle: { fontSize: 18, fontWeight: "700", textAlign: "center" },
  genSub: { fontSize: 13, textAlign: "center", lineHeight: 20 },
  genLabel: { fontSize: 15, fontWeight: "600", textAlign: "center" },
  genBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 12,
    gap: 8,
    marginTop: 8,
  },
  genBtnText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  progressTrack: {
    width: 220,
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
  },
  progressFill: { height: "100%", borderRadius: 4 },
  progressNum: { fontSize: 13, fontWeight: "600" },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 12 },
  contentHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  completeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  completeText: { fontSize: 12, fontWeight: "600" },
  regenBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  regenText: { fontSize: 12, fontWeight: "500" },
  section: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    gap: 8,
  },
  sectionKey: {
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  subKey: { fontSize: 12, fontWeight: "600" },
  strVal: { fontSize: 13, lineHeight: 20 },
  listItem: {
    borderLeftWidth: 2,
    paddingLeft: 10,
  },
});
