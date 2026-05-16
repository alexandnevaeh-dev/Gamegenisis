import { Feather } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

interface ProjectCardProps {
  id: string;
  name: string;
  theme: string;
  status: string;
  completedStages: string[];
  createdAt: string;
  onPress: () => void;
}

const STATUS_COLORS: Record<string, string> = {
  draft: "#6060a0",
  generating: "#f59e0b",
  ready: "#22c55e",
  exporting: "#06d6d0",
  exported: "#7c3aed",
};

const TOTAL_STAGES = 9;

export function ProjectCard({
  name,
  theme,
  status,
  completedStages,
  createdAt,
  onPress,
}: ProjectCardProps) {
  const colors = useColors();
  const pct = Math.round((completedStages.length / TOTAL_STAGES) * 100);
  const statusColor = STATUS_COLORS[status] ?? colors.mutedForeground;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: pressed ? colors.primary : colors.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <View style={styles.header}>
        <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
        <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={1}>
          {name}
        </Text>
        <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
      </View>

      <Text style={[styles.theme, { color: colors.mutedForeground }]} numberOfLines={1}>
        {theme}
      </Text>

      <View style={styles.progressRow}>
        <View style={[styles.progressTrack, { backgroundColor: colors.secondary }]}>
          <View
            style={[
              styles.progressFill,
              { width: `${pct}%` as any, backgroundColor: colors.primary },
            ]}
          />
        </View>
        <Text style={[styles.progressLabel, { color: colors.mutedForeground }]}>
          {completedStages.length}/{TOTAL_STAGES}
        </Text>
      </View>

      <View style={styles.footer}>
        <View style={[styles.badge, { backgroundColor: colors.secondary }]}>
          <Text style={[styles.badgeText, { color: statusColor }]}>
            {status.toUpperCase()}
          </Text>
        </View>
        <Text style={[styles.date, { color: colors.mutedForeground }]}>
          {new Date(createdAt).toLocaleDateString()}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    gap: 10,
    marginBottom: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  name: {
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
  },
  theme: {
    fontSize: 13,
    marginLeft: 18,
  },
  progressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
  },
  progressLabel: {
    fontSize: 12,
    fontWeight: "600",
    width: 32,
    textAlign: "right",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  date: {
    fontSize: 11,
  },
});
