import { db } from "@workspace/db";
import {
  generationJobsTable,
  stageOutputsTable,
  projectsTable,
} from "@workspace/db";
import { eq } from "drizzle-orm";
import { anthropic } from "@workspace/integrations-anthropic-ai";
import { logger } from "./logger";

function buildPrompt(
  stage: string,
  project: Record<string, unknown>,
  prev: Record<string, unknown>,
): string {
  const base = `
Project: ${project.name}
Theme: ${project.theme}
Art Style: ${project.artStyle ?? "pixel art"}
Tone: ${project.tone ?? "dark fantasy"}
Difficulty: ${project.difficulty ?? "normal"}
Inspiration: ${project.inspiration ?? "classic metroidvanias"}
Preferred Mechanics: ${project.preferredMechanics ?? "exploration, combat, abilities"}
`.trim();

  switch (stage) {
    case "concept":
      return `You are designing a metroidvania game. Generate a compelling game concept.

${base}

Return ONLY valid JSON (no markdown, no code blocks):
{
  "title": "game title",
  "tagline": "one-line tagline",
  "premise": "2-3 sentence premise",
  "hook": "what makes this unique",
  "uniqueSellingPoint": "main differentiator",
  "targetAudience": "who this is for",
  "genre": "specific genre tags",
  "estimatedPlaytime": "hours of gameplay"
}`;

    case "bible":
      return `Write the game bible for this metroidvania.

Concept: ${JSON.stringify(prev.concept ?? {})}
${base}

Return ONLY valid JSON:
{
  "worldName": "name of the game world",
  "worldDescription": "detailed world description",
  "artDirection": "specific visual style guide",
  "toneGuide": "tone and atmosphere guidelines",
  "namingConventions": "how places, characters, items are named",
  "colorPalette": ["#hex1", "#hex2", "#hex3", "#hex4"],
  "worldRules": ["rule1", "rule2", "rule3"],
  "forbiddenElements": ["thing1", "thing2"],
  "mechanicsPhilosophy": "core design philosophy",
  "difficultyDesign": "how difficulty is expressed"
}`;

    case "story":
      return `Write the story and lore for this metroidvania.

Bible: ${JSON.stringify(prev.bible ?? {})}
Concept: ${JSON.stringify(prev.concept ?? {})}

Return ONLY valid JSON:
{
  "mainStory": "detailed 3-act story structure",
  "worldHistory": "history of this world",
  "currentConflict": "what is happening now",
  "protagonist": { "name": "", "backstory": "", "motivation": "", "arc": "" },
  "antagonist": { "name": "", "backstory": "", "motivation": "" },
  "factions": [{ "name": "", "description": "", "goal": "", "alignment": "" }],
  "keyEvents": ["event1", "event2", "event3"],
  "plotTwists": ["twist1", "twist2"],
  "endings": ["ending1", "ending2"]
}`;

    case "characters":
      return `Create all characters for this metroidvania.

Story: ${JSON.stringify(prev.story ?? {})}
Bible: ${JSON.stringify(prev.bible ?? {})}

Return ONLY valid JSON:
{
  "protagonist": { "name": "", "class": "", "abilities": [], "personality": "", "dialogueStyle": "" },
  "npcs": [{ "name": "", "role": "", "location": "", "quest": "", "dialogueSamples": [] }],
  "enemies": [{ "name": "", "type": "", "biome": "", "behavior": "", "attackPatterns": [], "weaknesses": [], "loot": [] }],
  "minibosses": [{ "name": "", "biome": "", "phases": 1, "attackPatterns": [], "rewards": [] }],
  "bosses": [{ "name": "", "biome": "", "phases": 2, "storyRole": "", "rewards": [] }],
  "shopkeepers": [{ "name": "", "location": "", "personality": "" }]
}`;

    case "world":
      return `Design the complete world structure for this metroidvania.

Bible: ${JSON.stringify(prev.bible ?? {})}
Story: ${JSON.stringify(prev.story ?? {})}

Return ONLY valid JSON:
{
  "biomes": [{ "id": "b1", "name": "", "description": "", "atmosphere": "", "hazards": [], "colorScheme": "" }],
  "rooms": [{ "id": "r1", "name": "", "biomeId": "b1", "type": "combat", "connections": [], "contents": [] }],
  "worldMap": { "layout": "how areas connect", "verticality": "high", "secretsDensity": "medium" },
  "progressionGates": [{ "itemRequired": "", "unlocks": "", "location": "" }],
  "startArea": { "biomeId": "", "roomId": "", "description": "" },
  "finalArea": { "biomeId": "", "roomId": "", "description": "" },
  "fastTravel": { "enabled": true, "mechanic": "save rooms" }
}`;

    case "mechanics":
      return `Design all game mechanics for this metroidvania.

Bible: ${JSON.stringify(prev.bible ?? {})}
World: ${JSON.stringify(prev.world ?? {})}

Return ONLY valid JSON:
{
  "movement": { "walkSpeed": 200, "jumpHeight": 400, "abilities": ["double_jump", "wall_jump", "dash"] },
  "combat": { "attackTypes": [], "comboSystem": "", "dodge": true, "parry": false, "ranged": false },
  "abilities": [{ "id": "", "name": "", "description": "", "unlockBiome": "", "cooldown": 0 }],
  "upgrades": [{ "id": "", "name": "", "stat": "", "amount": 0, "currency": "coins" }],
  "inventory": { "slots": 20, "categories": [], "quickSlots": 4 },
  "checkpoints": { "type": "save_rooms", "healing": true, "enemyRespawn": true },
  "saveLoad": { "autoSave": true, "manualSave": true, "slots": 3 },
  "bossLogic": { "healthBars": 2, "enragePhase": true, "telegraphing": "high" },
  "xpSystem": { "enabled": true, "levels": 30, "stats": ["health", "attack", "defense"] }
}`;

    case "audio":
      return `Create complete audio direction for this metroidvania.

Bible: ${JSON.stringify(prev.bible ?? {})}
Story: ${JSON.stringify(prev.story ?? {})}

Return ONLY valid JSON:
{
  "musicStyle": "overall music style",
  "instruments": ["instrument1", "instrument2"],
  "biomeThemes": [{ "biome": "", "mood": "", "tempo": "", "description": "" }],
  "bossThemes": [{ "boss": "", "intensity": "high", "phaseChanges": true, "description": "" }],
  "ambience": [{ "location": "", "sounds": [], "atmosphere": "" }],
  "sfxCategories": {
    "movement": ["footstep", "jump", "land", "dash"],
    "combat": ["attack", "hit", "death", "ability"],
    "ui": ["menu", "select", "levelUp"],
    "world": ["door", "chest", "savePoint"]
  },
  "dynamicMusic": { "enabled": true, "combatLayer": true, "bossBuildup": true },
  "audioMixing": { "musicVolume": 0.7, "sfxVolume": 1.0, "ambientVolume": 0.5 }
}`;

    case "assets":
      return `Generate asset specifications for this metroidvania.

Bible: ${JSON.stringify(prev.bible ?? {})}
World: ${JSON.stringify(prev.world ?? {})}

Return ONLY valid JSON:
{
  "spriteSheets": [{ "id": "", "name": "", "description": "", "frameSize": "32x32", "animations": [], "styleNotes": "" }],
  "tilesets": [{ "biome": "", "tileSize": 32, "tiles": [], "backgroundLayers": [] }],
  "uiElements": [{ "element": "", "description": "", "dimensions": "", "states": [] }],
  "icons": [{ "name": "", "description": "", "style": "" }],
  "backgrounds": [{ "biome": "", "layers": [], "parallax": true, "description": "" }],
  "colorPalette": { "primary": [], "secondary": [], "accent": [], "ui": [] },
  "fonts": [{ "use": "", "fontStyle": "", "sizeRange": "" }],
  "particleEffects": [{ "name": "", "trigger": "", "description": "" }]
}`;

    case "prototype":
      return `Generate a Phaser 3 prototype configuration for this metroidvania.

Mechanics: ${JSON.stringify(prev.mechanics ?? {})}
World: ${JSON.stringify(prev.world ?? {})}

Return ONLY valid JSON:
{
  "playerConfig": { "speed": 200, "jumpForce": 400, "health": 100, "color": "#4fc3f7" },
  "startRoom": {
    "name": "Starting Chamber",
    "width": 800,
    "height": 600,
    "platforms": [
      { "x": 0, "y": 550, "width": 800, "height": 50 },
      { "x": 200, "y": 420, "width": 150, "height": 20 },
      { "x": 450, "y": 350, "width": 150, "height": 20 }
    ],
    "enemies": [{ "x": 600, "y": 510, "type": "patrol", "color": "#ef5350" }],
    "collectibles": [{ "x": 270, "y": 390, "type": "health" }, { "x": 520, "y": 320, "type": "coin" }]
  },
  "physicsConfig": { "gravity": 600, "friction": 0.9 },
  "touchControls": { "buttonSize": 64, "opacity": 0.7 },
  "colors": { "background": "#0d0d2b", "platform": "#4a4a8a", "player": "#4fc3f7", "enemy": "#ef5350" }
}`;

    default:
      return `Generate content for the ${stage} stage of this metroidvania game. Return valid JSON only.`;
  }
}

export async function runGeneration(
  jobId: string,
  projectId: string,
  stages: string[],
  modelOverrides?: Record<string, string>,
): Promise<void> {
  try {
    const [project] = await db
      .select()
      .from(projectsTable)
      .where(eq(projectsTable.id, projectId));
    if (!project) throw new Error("Project not found");

    for (let i = 0; i < stages.length; i++) {
      const stage = stages[i];
      const stageProgress = Math.floor((i / stages.length) * 90);

      await db
        .update(generationJobsTable)
        .set({
          status: "running",
          stage,
          progress: stageProgress,
          currentStep: `Generating ${stage}...`,
        })
        .where(eq(generationJobsTable.id, jobId));

      const prevOutputs = await db
        .select()
        .from(stageOutputsTable)
        .where(eq(stageOutputsTable.projectId, projectId));

      const prev: Record<string, unknown> = {};
      for (const o of prevOutputs) {
        if (o.content && o.status === "complete") {
          prev[o.stage] = o.content;
        }
      }

      const prompt = buildPrompt(
        stage,
        project as unknown as Record<string, unknown>,
        prev,
      );
      const modelId = modelOverrides?.[stage] ?? "claude-sonnet-4-6";

      const response = await anthropic.messages.create({
        model: modelId,
        max_tokens: 8192,
        messages: [{ role: "user", content: prompt }],
      });

      const block = response.content[0];
      const rawText = block.type === "text" ? block.text : "{}";

      let content: Record<string, unknown>;
      try {
        const cleaned = rawText
          .replace(/```json\s*/gi, "")
          .replace(/```\s*/g, "")
          .trim();
        content = JSON.parse(cleaned);
      } catch {
        const match = rawText.match(/\{[\s\S]*\}/);
        content = match ? (JSON.parse(match[0]) as Record<string, unknown>) : { raw: rawText };
      }

      const seed = `${projectId}-${stage}-${Date.now()}`;
      const existing = prevOutputs.find((o) => o.stage === stage);

      if (existing) {
        await db
          .update(stageOutputsTable)
          .set({
            content,
            status: "complete",
            modelUsed: modelId,
            promptSeed: seed,
            version: (existing.version ?? 1) + 1,
            updatedAt: new Date(),
          })
          .where(eq(stageOutputsTable.id, existing.id));
      } else {
        await db.insert(stageOutputsTable).values({
          projectId,
          stage,
          content,
          status: "complete",
          modelUsed: modelId,
          promptSeed: seed,
          version: 1,
        });
      }

      const completedSet = new Set(project.completedStages ?? []);
      completedSet.add(stage);
      await db
        .update(projectsTable)
        .set({ completedStages: [...completedSet], updatedAt: new Date() })
        .where(eq(projectsTable.id, projectId));
    }

    await db
      .update(generationJobsTable)
      .set({
        status: "complete",
        progress: 100,
        currentStep: "Complete",
      })
      .where(eq(generationJobsTable.id, jobId));
  } catch (err) {
    logger.error({ err, jobId }, "Generation failed");
    const errMsg = err instanceof Error ? err.message : "Unknown error";
    await db
      .update(generationJobsTable)
      .set({
        status: "failed",
        errorMessage: errMsg,
        currentStep: "Failed",
      })
      .where(eq(generationJobsTable.id, jobId));
  }
}
