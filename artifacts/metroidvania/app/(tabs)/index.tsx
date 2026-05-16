import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useListProjects } from "@workspace/api-client-react";
import { EmptyState } from "@/components/EmptyState";
import { ProjectCard } from "@/components/ProjectCard";
import { useColors } from "@/hooks/useColors";
import { useProject } from "@/state/projectStore";

export default function ProjectsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { setCurrentProjectId } = useProject();
  const { data: projects, isLoading, refetch } = useListProjects();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 + 84 : insets.bottom + 80;

  function handleOpenProject(id: string) {
    setCurrentProjectId(id);
    router.navigate("/(tabs)/studio");
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          { paddingTop: topPad + 12, borderBottomColor: colors.border, backgroundColor: colors.card },
        ]}
      >
        <View>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>
            MetroidForge AI
          </Text>
          <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
            Your game studio
          </Text>
        </View>
        <Pressable
          onPress={() => router.navigate("/create")}
          style={({ pressed }) => [
            styles.newBtn,
            { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Feather name="plus" size={18} color="#fff" />
          <Text style={styles.newBtnText}>New Game</Text>
        </Pressable>
      </View>

      {isLoading ? (
        <View style={styles.loadingBox}>
          <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>
            Loading projects...
          </Text>
        </View>
      ) : !projects || projects.length === 0 ? (
        <View style={{ flex: 1 }}>
          <EmptyState
            icon="grid"
            title="No games yet"
            subtitle="Tap New Game to start creating your first AI-generated metroidvania"
          />
        </View>
      ) : (
        <FlatList
          data={projects}
          keyExtractor={(p) => p.id}
          renderItem={({ item }) => (
            <ProjectCard
              id={item.id}
              name={item.name}
              theme={item.theme}
              status={item.status}
              completedStages={item.completedStages ?? []}
              createdAt={item.createdAt}
              onPress={() => handleOpenProject(item.id)}
            />
          )}
          contentContainerStyle={{
            padding: 16,
            paddingBottom: bottomPad,
          }}
          onRefresh={refetch}
          refreshing={isLoading}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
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
  headerTitle: {
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  headerSub: { fontSize: 12, marginTop: 2 },
  newBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  newBtnText: { color: "#fff", fontSize: 14, fontWeight: "700" },
  loadingBox: { flex: 1, alignItems: "center", justifyContent: "center" },
  loadingText: { fontSize: 14 },
});
