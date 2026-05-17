import { Feather } from "@expo/vector-icons";
import React, { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { useColors } from "@/hooks/useColors";

export interface StageGraphItem {
  stage: string;
  status: string;
}

type DerivedStatus =
  | "waiting"
  | "ready"
  | "running"
  | "complete"
  | "edited"
  | "failed";

interface StageDef {
  id: string;
  label: string;
  col: number;
  row: number;
  deps: string[];
  icon: keyof typeof Feather.glyphMap;
}

// Dependencies mirror artifacts/api-server/src/lib/generation-service.ts buildPrompt()
const GRAPH: StageDef[] = [
  { id: "concept",    label: "Concept",    col: 0, row: 1, deps: [],                       icon: "feather" },
  { id: "bible",      label: "Bible",      col: 1, row: 1, deps: ["concept"],              icon: "book-open" },
  { id: "story",      label: "Story",      col: 2, row: 1, deps: ["bible"],                icon: "edit-3" },
  { id: "characters", label: "Characters", col: 3, row: 0, deps: ["story", "bible"],       icon: "users" },
  { id: "world",      label: "World",      col: 3, row: 1, deps: ["bible", "story"],       icon: "map" },
  { id: "audio",      label: "Audio",      col: 3, row: 2, deps: ["bible", "story"],       icon: "music" },
  { id: "mechanics",  label: "Combat",     col: 4, row: 0, deps: ["bible", "world"],       icon: "zap" },
  { id: "assets",     label: "Assets",     col: 4, row: 2, deps: ["bible", "world"],       icon: "image" },
  { id: "prototype",  label: "Prototype",  col: 5, row: 1, deps: ["mechanics", "world"],   icon: "play" },
];

const NODE_W = 96;
const NODE_H = 64;
const COL_GAP = 44;
const ROW_GAP = 22;
const PAD_X = 16;
const PAD_Y = 16;

function nodePos(def: StageDef) {
  const x = PAD_X + def.col * (NODE_W + COL_GAP);
  const y = PAD_Y + def.row * (NODE_H + ROW_GAP);
  return { x, y, cx: x + NODE_W / 2, cy: y + NODE_H / 2 };
}

// Normalize whatever the API returns (pending, generating, complete, edited, failed, queued, running)
// into the derived visual state. Dependency readiness determines waiting vs ready.
function normalizeStatus(
  def: StageDef,
  rawStatus: string | undefined,
  depsComplete: boolean,
  isCurrentJob: boolean,
): DerivedStatus {
  if (isCurrentJob) return "running";
  const s = (rawStatus ?? "").toLowerCase();
  if (s === "complete") return "complete";
  if (s === "edited") return "edited";
  if (s === "failed") return "failed";
  if (s === "generating" || s === "running" || s === "queued") return "running";
  // pending or unknown -> ready if deps met, waiting otherwise
  return depsComplete ? "ready" : "waiting";
}

interface Props {
  items?: StageGraphItem[];
  activeStage: string;
  onSelect: (id: string) => void;
  currentJobStage?: string | null;
}

export function StageGraph({ items, activeStage, onSelect, currentJobStage }: Props) {
  const colors = useColors();

  const statusMap = useMemo(() => {
    const map = new Map<string, string>();
    items?.forEach((it) => map.set(it.stage, it.status));
    return map;
  }, [items]);

  const isComplete = (id: string) => {
    const s = (statusMap.get(id) ?? "").toLowerCase();
    return s === "complete" || s === "edited";
  };

  const statusFor = (def: StageDef): DerivedStatus => {
    const depsComplete = def.deps.length === 0 || def.deps.every(isComplete);
    return normalizeStatus(def, statusMap.get(def.id), depsComplete, currentJobStage === def.id);
  };

  const totalCols = Math.max(...GRAPH.map((g) => g.col)) + 1;
  const totalRows = Math.max(...GRAPH.map((g) => g.row)) + 1;
  const width = PAD_X * 2 + totalCols * NODE_W + (totalCols - 1) * COL_GAP;
  const height = PAD_Y * 2 + totalRows * NODE_H + (totalRows - 1) * ROW_GAP;

  const edgePath = (from: StageDef, to: StageDef) => {
    const a = nodePos(from);
    const b = nodePos(to);
    const x1 = a.x + NODE_W;
    const y1 = a.cy;
    const x2 = b.x;
    const y2 = b.cy;
    const mx = (x1 + x2) / 2;
    return `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
  };

  const statusColor = (s: DerivedStatus) => {
    switch (s) {
      case "complete":
      case "edited":
        return colors.success ?? "#22c55e";
      case "running":
        return colors.primary;
      case "failed":
        return colors.destructive ?? "#ef4444";
      case "ready":
        return colors.accent ?? "#06d6d0";
      default:
        return colors.border;
    }
  };

  const statusLabel = (s: DerivedStatus) => {
    if (s === "complete" || s === "edited") return "done";
    if (s === "waiting") return "waiting";
    return s;
  };

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[styles.scroll, { backgroundColor: colors.card, borderTopColor: colors.border }]}
      contentContainerStyle={{ paddingVertical: 8 }}
    >
      <View style={{ width, height }}>
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          {GRAPH.flatMap((node) =>
            node.deps.map((depId) => {
              const dep = GRAPH.find((g) => g.id === depId);
              if (!dep) return null;
              const fromDone = isComplete(depId);
              const toStatus = statusFor(node);
              const stroke = fromDone
                ? toStatus === "complete" || toStatus === "edited"
                  ? colors.success ?? "#22c55e"
                  : colors.accent ?? "#06d6d0"
                : colors.border;
              return (
                <Path
                  key={`${depId}-${node.id}`}
                  d={edgePath(dep, node)}
                  stroke={stroke}
                  strokeWidth={2}
                  fill="none"
                  opacity={fromDone ? 0.9 : 0.5}
                />
              );
            }),
          )}
        </Svg>

        {GRAPH.map((node) => {
          const pos = nodePos(node);
          const status = statusFor(node);
          const isActive = activeStage === node.id;
          const ringColor = statusColor(status);
          const isWaiting = status === "waiting";

          return (
            <Pressable
              key={node.id}
              onPress={() => onSelect(node.id)}
              style={({ pressed }) => [
                styles.node,
                {
                  left: pos.x,
                  top: pos.y,
                  width: NODE_W,
                  height: NODE_H,
                  backgroundColor: isActive ? colors.primary : colors.secondary,
                  borderColor: isActive ? colors.primary : ringColor,
                  opacity: pressed ? 0.85 : isWaiting ? 0.7 : 1,
                },
              ]}
            >
              <View style={styles.nodeRow}>
                <Feather
                  name={node.icon}
                  size={12}
                  color={isActive ? "#fff" : ringColor}
                />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.nodeLabel,
                    { color: isActive ? "#fff" : colors.foreground },
                  ]}
                >
                  {node.label}
                </Text>
              </View>
              <View style={styles.statusRow}>
                <View
                  style={[styles.statusDot, { backgroundColor: ringColor }]}
                />
                <Text
                  style={[
                    styles.statusText,
                    { color: isActive ? "#fff" : colors.mutedForeground },
                  ]}
                >
                  {statusLabel(status)}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    borderTopWidth: 1,
  },
  node: {
    position: "absolute",
    borderRadius: 12,
    borderWidth: 1.5,
    paddingHorizontal: 8,
    paddingVertical: 8,
    justifyContent: "space-between",
  },
  nodeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  nodeLabel: {
    fontSize: 12,
    fontWeight: "700",
    flex: 1,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "600",
    textTransform: "capitalize",
  },
});
