import React, { createContext, useContext, useState } from "react";

export const STAGES = [
  { id: "concept", label: "Concept" },
  { id: "bible", label: "Bible" },
  { id: "story", label: "Story" },
  { id: "characters", label: "Characters" },
  { id: "world", label: "World" },
  { id: "mechanics", label: "Combat" },
  { id: "audio", label: "Audio" },
  { id: "assets", label: "Assets" },
  { id: "prototype", label: "Prototype" },
];

interface ProjectContextType {
  currentProjectId: string | null;
  setCurrentProjectId: (id: string | null) => void;
  activeStage: string;
  setActiveStage: (stage: string) => void;
}

const ProjectContext = createContext<ProjectContextType>({
  currentProjectId: null,
  setCurrentProjectId: () => {},
  activeStage: "concept",
  setActiveStage: () => {},
});

export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [activeStage, setActiveStage] = useState("concept");

  return (
    <ProjectContext.Provider
      value={{ currentProjectId, setCurrentProjectId, activeStage, setActiveStage }}
    >
      {children}
    </ProjectContext.Provider>
  );
}

export function useProject() {
  return useContext(ProjectContext);
}
