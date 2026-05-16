import { Feather } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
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
  useGetProject,
  useListStageOutputs,
  useTriggerGeneration,
  useRegenerateStage,
  useListProjectJobs,
  useGetJob,
} from "@workspace/api-client-react";
import { EmptyState } from "@/components/EmptyState";
import { StagePanel } from "@/components/StagePanel";
import { useColors } from "@/hooks/useColors";
import { useProject, STAGES } from "@/state/projectStore";

function useActiveJob(projectId: string | null) {
  const { data: jobs } = useListProjectJobs(projectId ?? "", {
    query: { enabled: !!projectId, refetchInterval: 2000 },
  });
  const activeJob = jobs?.find(
    (j) => j.status === "queued" || j.status === "running",
  );
  const { data: jobDetail } = useGetJob(activeJob?.id ?? "", {
    query: { enabled: !!activeJob, refetchInterval: 1500 },
  });
  return jobDetail ?? activeJob ?? null;
}

export default function StudioScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { currentProjectId, activeStage, setActiveStage } = useProject();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const { data: project } = useGetProject(currentProjectId ?? "", {
    query: { enabled: !!currentProjectId, refetchInterval: 5000 },
  });

  const { data: stages, refetch: refetchStages } = useListStageOutputs(
    currentProjectId ?? "",
    { query: { enabled: !!currentProjectId, refetchInterval: 3000 } },
  );

  const triggerMutation = useTriggerGeneration();
  const regenMutation = useRegenerateStage();
  const activeJob = useActiveJob(currentProjectId);

  const isGenerating =
    activeJob?.status === "running" || activeJob?.status === "queued";

  if (!currentProjectId) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <View style={{ height: topPad }} />
        <EmptyState
          icon="cpu"
          title="No project selected"
          subtitle="Go to Projects and tap a game to open the studio"
        />
      </View>
    );
  }

  const currentStage = stages?.find((s) => s.stage === activeStage);
  const stageIsGenerating =
    isGenerating && activeJob?.stage === activeStage;

  function handleGenerate(stageId: string) {
    if (!currentProjectId) return;
    triggerMutation.mutate(
      { projectId: currentProjectId, data: { stages: [stageId as any] } },
      { onSuccess: () => refetchStages() },
    );
  }

  function handleRegenerate(stageId: string) {
    if (!currentProjectId) return;
    regenMutation.mutate(
      { projectId: currentProjectId, stage: stageId, data: {} },
      { onSuccess: () => refetchStages() },
    );
  }

  function handleGenerateAll() {
    if (!currentProjectId) return;
    triggerMutation.mutate(
      {
        projectId: currentProjectId,
        data: { stages: ["concept", "bible", "story", "characters", "world", "mechanics", "audio", "assets", "prototype"] },
      },
      { onSuccess: () => refetchStages() },
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: topPad + 10,
            backgroundColor: colors.card,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.headerTop}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.projectName, { color: colors.foreground }]} numberOfLines={1}>
              {project?.name ?? "Loading..."}
            </Text>
            <Text style={[styles.projectTheme, { color: colors.mutedForeground }]}>
              {project?.theme ?? ""}
              {isGenerating ? " — Generating..." : ""}
            </Text>
          </View>
          <Pressable
            onPress={handleGenerateAll}
            disabled={isGenerating}
            style={({ pressed }) => [
              styles.genAllBtn,
              {
                backgroundColor: isGenerating ? colors.secondary : colors.primary,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Feather name="zap" size={14} color="#fff" />
            <Text style={styles.genAllText}>
              {isGenerating ? "Generating" : "Generate All"}
            </Text>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.stageTabs}
        >
          {STAGES.map((s) => {
            const stageData = stages?.find((sd) => sd.stage === s.id);
            const isActive = activeStage === s.id;
            const isDone = stageData?.status === "complete" || stageData?.status === "edited";
            const isFail = stageData?.status === "failed";
            return (
              <Pressable
                key={s.id}
                onPress={() => setActiveStage(s.id)}
                style={[
                  styles.stageTab,
                  {
                    backgroundColor: isActive ? colors.primary : colors.secondary,
                    borderColor: isActive ? colors.primary : colors.border,
                  },
                ]}
              >
                {isDone && (
                  <View style={[styles.stageDot, { backgroundColor: colors.success }]} />
                )}
                {isFail && (
                  <View style={[styles.stageDot, { backgroundColor: colors.destructive }]} />
                )}
                <Text
                  style={[
                    styles.stageTabText,
                    { color: isActive ? "#fff" : colors.secondaryForeground },
                  ]}
                >
                  {s.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <StagePanel
        stage={activeStage}
        status={currentStage?.status}
        content={currentStage?.content as Record<string, unknown> | null}
        progress={stageIsGenerating ? (activeJob?.progress ?? 0) : undefined}
        currentStep={stageIsGenerating ? activeJob?.currentStep : undefined}
        isGenerating={stageIsGenerating}
        onGenerate={() => handleGenerate(activeStage)}
        onRegenerate={() => handleRegenerate(activeStage)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    borderBottomWidth: 1,
    paddingBottom: 0,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
  },
  projectName: { fontSize: 17, fontWeight: "800" },
  projectTheme: { fontSize: 12, marginTop: 2 },
  genAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
  },
  genAllText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  stageTabs: {
    paddingHorizontal: 12,
    paddingBottom: 10,
    gap: 8,
    flexDirection: "row",
  },
  stageTab: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  stageTabText: { fontSize: 13, fontWeight: "600" },
  stageDot: { width: 6, height: 6, borderRadius: 3 },
});
