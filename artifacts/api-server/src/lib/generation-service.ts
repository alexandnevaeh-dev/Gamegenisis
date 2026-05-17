import { db } from "@workspace/db";
import {
  generationJobsTable,
  stageOutputsTable,
  projectsTable,
} from "@workspace/db";
import { eq } from "drizzle-orm";
import { anthropic } from "@workspace/integrations-anthropic-ai";
import { logger } from "./logger";

type Prev = Record<string, unknown>;

function pick(obj: unknown, keys: string[]): Record<string, unknown> {
  if (!obj || typeof obj !== "object") return {};
  const o = obj as Record<string, unknown>;
  return Object.fromEntries(keys.filter((k) => k in o).map((k) => [k, o[k]]));
}

function slim(prev: Prev): {
  concept: Record<string, unknown>;
  bible: Record<string, unknown>;
  story: Record<string, unknown>;
  world: Record<string, unknown>;
  mechanics: Record<string, unknown>;
} {
  const concept = pick(prev.concept, ["title", "tagline", "premise", "genre", "hook"]);
  const bible = pick(prev.bible, [
    "worldName", "worldDescription", "toneGuide", "artDirection",
    "namingConventions", "colorPalette", "mechanicsPhilosophy", "difficultyDesign",
  ]);
  const story = pick(prev.story, [
    "mainStory", "currentConflict", "protagonist", "antagonist",
  ]);
  const rawWorld = prev.world as Record<string, unknown> | undefined;
  const world = rawWorld
    ? {
        biomes: (rawWorld.biomes as unknown[] | undefined)?.map((b) =>
          pick(b, ["id", "name", "atmosphere", "colorScheme"]),
        ) ?? [],
        progressionGates: rawWorld.progressionGates,
        startArea: rawWorld.startArea,
        worldMap: rawWorld.worldMap,
      }
    : {};
  const mechanics = pick(prev.mechanics, ["movement", "combat", "abilities", "physicsConfig"]);
  return { concept, bible, story, world, mechanics };
}

function buildPrompt(
  stage: string,
  project: Record<string, unknown>,
  prev: Prev,
): string {
  const base = `Project: ${project.name}
Theme: ${project.theme}
Art Style: ${project.artStyle ?? "pixel art"}
Tone: ${project.tone ?? "dark fantasy"}
Difficulty: ${project.difficulty ?? "normal"}
Inspiration: ${project.inspiration ?? "classic metroidvanias"}`.trim();

  const s = slim(prev);

  switch (stage) {
    case "concept":
      return `Design a metroidvania game concept. Return ONLY valid JSON:

${base}

{
  "title": "game title",
  "tagline": "one-line tagline",
  "premise": "2-3 sentence premise",
  "hook": "what makes this unique (1 sentence)",
  "uniqueSellingPoint": "main differentiator (1 sentence)",
  "targetAudience": "who this is for (1 sentence)",
  "genre": "specific genre tags",
  "estimatedPlaytime": "X-Y hours"
}`;

    case "bible":
      return `Write the game bible for this metroidvania. Be concise. Return ONLY valid JSON:

${base}
Concept: ${JSON.stringify(s.concept)}

{
  "worldName": "string",
  "worldDescription": "2 sentence world description",
  "artDirection": "visual style in 1-2 sentences",
  "toneGuide": "tone in 1 sentence",
  "namingConventions": "naming style in 1 sentence",
  "colorPalette": ["#hex1", "#hex2", "#hex3", "#hex4"],
  "worldRules": ["rule1", "rule2", "rule3"],
  "forbiddenElements": ["thing1", "thing2"],
  "mechanicsPhilosophy": "1 sentence",
  "difficultyDesign": "1 sentence"
}`;

    case "story":
      return `Write the story for this metroidvania. Each string max 2 sentences. Return ONLY valid JSON:

${base}
Concept: ${JSON.stringify(s.concept)}
Bible: ${JSON.stringify(s.bible)}

{
  "mainStory": "3-act story summary",
  "worldHistory": "world history",
  "currentConflict": "current conflict",
  "protagonist": { "name": "string", "backstory": "string", "motivation": "string", "arc": "string" },
  "antagonist": { "name": "string", "backstory": "string", "motivation": "string" },
  "factions": [
    { "name": "string", "description": "string", "goal": "string", "alignment": "hero" },
    { "name": "string", "description": "string", "goal": "string", "alignment": "villain" }
  ],
  "keyEvents": ["event1", "event2", "event3", "event4", "event5"],
  "plotTwists": ["twist1", "twist2"],
  "endings": ["good ending", "bad ending"]
}`;

    case "characters":
      return `Create characters for this metroidvania. Short strings only. Return ONLY valid JSON:

${base}
Bible: ${JSON.stringify(s.bible)}
Story: ${JSON.stringify(s.story)}

{
  "protagonist": { "name": "string", "class": "string", "abilities": ["a1", "a2", "a3"], "personality": "string", "dialogueStyle": "string" },
  "npcs": [
    { "name": "string", "role": "string", "location": "string", "quest": "string", "dialogueSamples": ["line1", "line2"] },
    { "name": "string", "role": "string", "location": "string", "quest": "string", "dialogueSamples": ["line1", "line2"] }
  ],
  "enemies": [
    { "name": "string", "type": "string", "biome": "string", "behavior": "string", "attackPatterns": ["p1", "p2"], "weaknesses": ["w1"], "loot": ["item1"] },
    { "name": "string", "type": "string", "biome": "string", "behavior": "string", "attackPatterns": ["p1"], "weaknesses": ["w1"], "loot": ["item1"] },
    { "name": "string", "type": "string", "biome": "string", "behavior": "string", "attackPatterns": ["p1"], "weaknesses": ["w1"], "loot": ["item1"] }
  ],
  "minibosses": [
    { "name": "string", "biome": "string", "phases": 2, "attackPatterns": ["p1", "p2"], "rewards": ["r1"] },
    { "name": "string", "biome": "string", "phases": 2, "attackPatterns": ["p1"], "rewards": ["r1"] }
  ],
  "bosses": [
    { "name": "string", "biome": "string", "phases": 2, "storyRole": "string", "rewards": ["r1", "r2"] },
    { "name": "string", "biome": "string", "phases": 3, "storyRole": "string", "rewards": ["r1", "r2"] }
  ],
  "shopkeepers": [{ "name": "string", "location": "string", "personality": "string" }]
}`;

    case "world":
      return `Design the world for this metroidvania. Short strings only. Return ONLY valid JSON:

${base}
Bible: ${JSON.stringify(s.bible)}
Story summary: ${s.story.mainStory ?? ""} ${s.story.currentConflict ?? ""}

{
  "biomes": [
    { "id": "b1", "name": "string", "description": "string", "atmosphere": "string", "hazards": ["h1"], "colorScheme": "string" },
    { "id": "b2", "name": "string", "description": "string", "atmosphere": "string", "hazards": ["h1"], "colorScheme": "string" },
    { "id": "b3", "name": "string", "description": "string", "atmosphere": "string", "hazards": ["h1"], "colorScheme": "string" },
    { "id": "b4", "name": "string", "description": "string", "atmosphere": "string", "hazards": ["h1"], "colorScheme": "string" }
  ],
  "rooms": [
    { "id": "r1", "name": "string", "biomeId": "b1", "type": "combat", "connections": ["r2"], "contents": ["enemy"] },
    { "id": "r2", "name": "string", "biomeId": "b1", "type": "boss", "connections": ["r1", "r3"], "contents": ["boss"] },
    { "id": "r3", "name": "string", "biomeId": "b2", "type": "exploration", "connections": ["r2", "r4"], "contents": ["collectible"] },
    { "id": "r4", "name": "string", "biomeId": "b3", "type": "save", "connections": ["r3", "r5"], "contents": ["savePoint"] },
    { "id": "r5", "name": "string", "biomeId": "b4", "type": "boss", "connections": ["r4"], "contents": ["finalBoss"] }
  ],
  "worldMap": { "layout": "string", "verticality": "high", "secretsDensity": "medium" },
  "progressionGates": [
    { "itemRequired": "string", "unlocks": "string", "location": "string" },
    { "itemRequired": "string", "unlocks": "string", "location": "string" }
  ],
  "startArea": { "biomeId": "b1", "roomId": "r1", "description": "string" },
  "finalArea": { "biomeId": "b4", "roomId": "r5", "description": "string" },
  "fastTravel": { "enabled": true, "mechanic": "save rooms" }
}`;

    case "mechanics":
      return `Design game mechanics for this metroidvania. Return ONLY valid JSON:

${base}
Bible mechanics: ${s.bible.mechanicsPhilosophy ?? ""} ${s.bible.difficultyDesign ?? ""}
World biomes: ${JSON.stringify((s.world.biomes as unknown[] | undefined)?.map((b) => (b as Record<string, unknown>).name) ?? [])}

{
  "movement": { "walkSpeed": 200, "jumpHeight": 400, "abilities": ["double_jump", "wall_jump", "dash"] },
  "combat": { "attackTypes": ["melee", "ranged"], "comboSystem": "string", "dodge": true, "parry": false },
  "abilities": [
    { "id": "a1", "name": "string", "description": "string", "unlockBiome": "b1", "cooldown": 0 },
    { "id": "a2", "name": "string", "description": "string", "unlockBiome": "b2", "cooldown": 2 },
    { "id": "a3", "name": "string", "description": "string", "unlockBiome": "b3", "cooldown": 3 }
  ],
  "upgrades": [
    { "id": "u1", "name": "string", "stat": "health", "amount": 25, "currency": "coins" },
    { "id": "u2", "name": "string", "stat": "attack", "amount": 10, "currency": "coins" },
    { "id": "u3", "name": "string", "stat": "defense", "amount": 5, "currency": "coins" }
  ],
  "inventory": { "slots": 20, "categories": ["weapons", "consumables", "keys"], "quickSlots": 4 },
  "checkpoints": { "type": "save_rooms", "healing": true, "enemyRespawn": true },
  "saveLoad": { "autoSave": true, "manualSave": true, "slots": 3 },
  "bossLogic": { "healthBars": 2, "enragePhase": true, "telegraphing": "high" },
  "xpSystem": { "enabled": true, "levels": 30, "stats": ["health", "attack", "defense"] },
  "physicsConfig": { "gravity": 600, "friction": 0.9 }
}`;

    case "audio":
      return `Create audio direction for this metroidvania. Short strings only. Return ONLY valid JSON:

${base}
Tone: ${s.bible.toneGuide ?? ""}
Biomes: ${JSON.stringify((s.world.biomes as unknown[] | undefined)?.map((b) => pick(b, ["name", "atmosphere"])) ?? [])}

{
  "musicStyle": "string",
  "instruments": ["inst1", "inst2", "inst3"],
  "biomeThemes": [
    { "biome": "string", "mood": "string", "tempo": "medium", "description": "string" },
    { "biome": "string", "mood": "string", "tempo": "fast", "description": "string" },
    { "biome": "string", "mood": "string", "tempo": "slow", "description": "string" }
  ],
  "bossThemes": [
    { "boss": "string", "intensity": "high", "phaseChanges": true, "description": "string" },
    { "boss": "string", "intensity": "extreme", "phaseChanges": true, "description": "string" }
  ],
  "ambience": [
    { "location": "string", "sounds": ["sound1", "sound2"], "atmosphere": "string" },
    { "location": "string", "sounds": ["sound1"], "atmosphere": "string" }
  ],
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
      return `Generate asset specs for this metroidvania. Short strings only. Return ONLY valid JSON:

${base}
Art direction: ${s.bible.artDirection ?? ""}
Color palette: ${JSON.stringify(s.bible.colorPalette ?? [])}
Biome colors: ${JSON.stringify((s.world.biomes as unknown[] | undefined)?.map((b) => pick(b, ["name", "colorScheme"])) ?? [])}

{
  "spriteSheets": [
    { "id": "player", "name": "string", "description": "string", "frameSize": "32x32", "animations": ["idle", "run", "jump", "attack"], "styleNotes": "string" },
    { "id": "enemy1", "name": "string", "description": "string", "frameSize": "32x32", "animations": ["idle", "attack", "death"], "styleNotes": "string" },
    { "id": "boss1", "name": "string", "description": "string", "frameSize": "64x64", "animations": ["idle", "phase1", "phase2"], "styleNotes": "string" }
  ],
  "tilesets": [
    { "biome": "string", "tileSize": 32, "tiles": ["floor", "wall", "ceiling", "platform"], "backgroundLayers": ["far", "mid", "near"] },
    { "biome": "string", "tileSize": 32, "tiles": ["floor", "wall", "hazard"], "backgroundLayers": ["far", "near"] }
  ],
  "uiElements": [
    { "element": "healthBar", "description": "string", "dimensions": "200x20", "states": ["full", "half", "low"] },
    { "element": "minimapFrame", "description": "string", "dimensions": "150x150", "states": ["normal"] }
  ],
  "icons": [
    { "name": "healthPickup", "description": "string", "style": "string" },
    { "name": "abilityIcon", "description": "string", "style": "string" }
  ],
  "backgrounds": [
    { "biome": "string", "layers": ["sky", "mountains", "trees"], "parallax": true, "description": "string" }
  ],
  "colorPalette": { "primary": ["#hex"], "secondary": ["#hex"], "accent": ["#hex"], "ui": ["#hex"] },
  "fonts": [
    { "use": "ui", "fontStyle": "pixel", "sizeRange": "8-16px" },
    { "use": "dialogue", "fontStyle": "pixel", "sizeRange": "10-12px" }
  ],
  "particleEffects": [
    { "name": "dashTrail", "trigger": "player dash", "description": "string" },
    { "name": "hitSpark", "trigger": "enemy hit", "description": "string" }
  ]
}`;

    case "prototype":
      return `Generate a Phaser 3 prototype config for this metroidvania. Return ONLY valid JSON:

${base}
Player: speed=${(s.mechanics.movement as Record<string, unknown> | undefined)?.walkSpeed ?? 200}, jump=${(s.mechanics.movement as Record<string, unknown> | undefined)?.jumpHeight ?? 400}
Physics: ${JSON.stringify(s.mechanics.physicsConfig ?? { gravity: 600, friction: 0.9 })}
Start area: ${JSON.stringify(s.world.startArea ?? {})}

{
  "playerConfig": { "speed": 200, "jumpForce": 400, "health": 100, "color": "#4fc3f7" },
  "startRoom": {
    "name": "Starting Chamber",
    "width": 800,
    "height": 600,
    "platforms": [
      { "x": 0, "y": 550, "width": 800, "height": 50 },
      { "x": 200, "y": 420, "width": 150, "height": 20 },
      { "x": 450, "y": 350, "width": 150, "height": 20 },
      { "x": 100, "y": 280, "width": 120, "height": 20 }
    ],
    "enemies": [
      { "x": 600, "y": 510, "type": "patrol", "color": "#ef5350" },
      { "x": 320, "y": 380, "type": "static", "color": "#ef5350" }
    ],
    "collectibles": [
      { "x": 270, "y": 390, "type": "health" },
      { "x": 520, "y": 320, "type": "coin" },
      { "x": 150, "y": 250, "type": "coin" }
    ]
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

      const prev: Prev = {};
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
        max_tokens: 16384,
        messages: [{ role: "user", content: prompt }],
      });

      if (response.stop_reason === "max_tokens") {
        throw new Error(
          `Stage "${stage}" response was cut off (max_tokens reached). Try a more capable model or contact support.`,
        );
      }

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
        if (match) {
          try {
            content = JSON.parse(match[0]) as Record<string, unknown>;
          } catch {
            throw new Error(`Stage "${stage}" returned malformed JSON. Please retry.`);
          }
        } else {
          throw new Error(`Stage "${stage}" returned malformed JSON. Please retry.`);
        }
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
