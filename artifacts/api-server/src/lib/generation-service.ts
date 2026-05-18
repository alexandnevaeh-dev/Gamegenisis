import { db } from "@workspace/db";
import {
  generationJobsTable,
  stageOutputsTable,
  projectsTable,
} from "@workspace/db";
import { eq } from "drizzle-orm";
import { modelConfigsTable } from "@workspace/db";
import { logger } from "./logger";
import { getCompletion, type CustomKeys } from "./ai-providers";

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

    case "prototype": {
      const biomes = (s.world.biomes as unknown[] | undefined) ?? [];
      const bosses =
        ((prev.characters as Record<string, unknown> | undefined)?.bosses as unknown[] | undefined) ?? [];
      const protagonist =
        ((prev.characters as Record<string, unknown> | undefined)?.protagonist as Record<string, unknown> | undefined) ??
        {};
      return `Generate a full multi-room metroidvania prototype config. The game must include interconnected rooms, doors, a boss with a unique ability reward, breakable walls, fast-travel teleporters, deep collectibles (health tanks, missile expansions, map pieces, lore fragments), and 3 endings keyed off completion %. Return ONLY valid JSON:

${base}
Art direction: ${s.bible.artDirection ?? "dark atmospheric pixel art"}
Color palette: ${JSON.stringify(s.bible.colorPalette ?? ["#0d0d2b", "#7c3aed", "#06d6d0", "#ef5350"])}
Protagonist: ${JSON.stringify(pick(protagonist, ["name", "class", "personality"]))}
Biomes: ${JSON.stringify(biomes.slice(0, 4).map((b) => pick(b, ["id", "name", "atmosphere", "colorScheme"])))}
Bosses available: ${JSON.stringify(bosses.slice(0, 3).map((b) => pick(b, ["name", "biome", "phases", "storyRole", "rewards"])))}

Rules:
- Generate EXACTLY 4 rooms with ids "r1","r2","r3","r4". Each room: width=1800, height=600.
- Each room represents a different biome from the world (use the biomes provided).
- bgColors per room: 3 dark hex colors matching that biome.
- Each room: 6-9 platforms creating interesting traversal. Always include a ground platform { x:0, y:550, width:1800, height:50 }.
- Each room: 2-4 enemies (mix of "patrol" and "flying") with hp 25-45, thematic colors.
- Hazards: 1-3 spike strips per room placed at the gaps.
- savePoints: 1-2 per room at natural rest spots.
- abilityPickups distribution (place them so each unlocks new traversal in later rooms):
    r1: { type: "double_jump" }
    r2: { type: "wall_jump" } and { type: "shoot" }
    r3: { type: "dash" }
    The boss in r4 must have grantsAbility:"missile"
- breakables: 1-2 per room. brokenBy: "dash" (crumble walls) or "missile" (bomb walls). Place them gating optional collectibles.
- collectibles per room: include AT LEAST one of each across the whole game — "coin", "health", "health_tank" (permanent +20 HP), "missile_expansion" (+2 missiles), "map_piece" (reveals nearby rooms), and 2-3 "lore" items with a "text" field containing 1-2 sentences of in-world environmental story (no dialogue tags, just lore — e.g. "The first wardens descended here...").
- doors: link rooms in a chain r1↔r2↔r3↔r4. Each door uses {x,y,w:24,h:50,toRoom,toX,toY}. The door at the right edge of r1 (x:1750) opens into r2 (toX:80). The door at the left edge of r2 (x:20) returns to r1 (toX:1700). Same pattern for r2↔r3 and r3↔r4. A door MAY have "lockedBy":"<ability>" to require an ability — use this for the r3→r4 door, lockedBy:"shoot".
- teleporters: place ONE teleporter in r1 and ONE in r4 with unique numeric ids — these enable fast travel after activation.
- r4 must contain a boss with phases:3, hp:300-400, and grantsAbility:"missile". Use a boss name from the bosses list when possible. Place boss at roughly { x:880, y:460, w:80, h:90 }.
- startRoomId: "r1". endRoomId: "r4".
- endings: 3 entries (good / neutral / bad), each 1-2 sentences, environmental storytelling tone matching the world. good = found everything; neutral = mostly finished; bad = rushed.

{
  "playerConfig": { "speed": 210, "jumpForce": 440, "health": 100, "color": "#heroColor", "startAbilities": [] },
  "startRoomId": "r1",
  "endRoomId": "r4",
  "endings": {
    "good": "2-sentence true ending tied to lore",
    "neutral": "2-sentence neutral ending",
    "bad": "2-sentence bad ending"
  },
  "rooms": [
    {
      "id": "r1",
      "name": "thematic name from biome 1",
      "biome": "biome1",
      "width": 1800, "height": 600,
      "bgColors": ["#dark1","#dark2","#dark3"],
      "platforms": [
        { "x":0,"y":550,"width":1800,"height":50 },
        { "x":180,"y":430,"width":140,"height":18 },
        { "x":380,"y":370,"width":140,"height":18 },
        { "x":600,"y":320,"width":150,"height":18 },
        { "x":900,"y":400,"width":120,"height":18 },
        { "x":1130,"y":310,"width":150,"height":18 },
        { "x":1400,"y":420,"width":140,"height":18 }
      ],
      "enemies": [
        { "x":420,"y":342,"type":"patrol","hp":35,"color":"#themeCol","w":26,"h":26 },
        { "x":950,"y":372,"type":"patrol","hp":35,"color":"#themeCol","w":26,"h":26 },
        { "x":700,"y":260,"type":"flying","hp":22,"color":"#flierCol","w":28,"h":24 }
      ],
      "abilityPickups": [{ "x":210,"y":400,"type":"double_jump" }],
      "hazards": [{ "x":540,"y":538,"w":80,"h":12,"type":"spikes" }],
      "savePoints": [{ "x":80,"y":522 }],
      "collectibles": [
        { "x":405,"y":340,"type":"coin" },
        { "x":1170,"y":280,"type":"health_tank" },
        { "x":1450,"y":390,"type":"lore","text":"1-2 sentence lore fragment about this biome" }
      ],
      "breakables": [{ "x":1700,"y":510,"w":40,"h":40,"brokenBy":"dash" }],
      "doors": [{ "x":1750,"y":500,"w":24,"h":50,"toRoom":"r2","toX":80,"toY":460 }],
      "teleporters": [{ "x":140,"y":550,"id":1 }]
    },
    {
      "id": "r2",
      "name": "thematic name from biome 2",
      "biome": "biome2",
      "width": 1800, "height": 600,
      "bgColors": ["#dark1","#dark2","#dark3"],
      "platforms": [
        { "x":0,"y":550,"width":1800,"height":50 },
        { "x":200,"y":440,"width":120,"height":18 },
        { "x":420,"y":380,"width":140,"height":18 },
        { "x":660,"y":320,"width":150,"height":18 },
        { "x":900,"y":280,"width":140,"height":18 },
        { "x":1140,"y":350,"width":160,"height":18 },
        { "x":1400,"y":430,"width":130,"height":18 }
      ],
      "enemies": [
        { "x":500,"y":352,"type":"patrol","hp":40,"color":"#themeCol","w":26,"h":26 },
        { "x":1450,"y":402,"type":"patrol","hp":40,"color":"#themeCol","w":26,"h":26 },
        { "x":820,"y":240,"type":"flying","hp":28,"color":"#flierCol","w":28,"h":24 }
      ],
      "abilityPickups": [
        { "x":250,"y":410,"type":"wall_jump" },
        { "x":940,"y":240,"type":"shoot" }
      ],
      "hazards": [{ "x":320,"y":538,"w":80,"h":12,"type":"spikes" }],
      "savePoints": [{ "x":1750,"y":522 }],
      "collectibles": [
        { "x":690,"y":290,"type":"missile_expansion" },
        { "x":1170,"y":320,"type":"map_piece" },
        { "x":460,"y":350,"type":"lore","text":"1-2 sentence lore fragment about this biome" }
      ],
      "breakables": [{ "x":1600,"y":510,"w":40,"h":40,"brokenBy":"missile" }],
      "doors": [
        { "x":20,"y":500,"w":24,"h":50,"toRoom":"r1","toX":1700,"toY":460 },
        { "x":1750,"y":500,"w":24,"h":50,"toRoom":"r3","toX":80,"toY":460 }
      ],
      "teleporters": []
    },
    {
      "id": "r3",
      "name": "thematic name from biome 3",
      "biome": "biome3",
      "width": 1800, "height": 600,
      "bgColors": ["#dark1","#dark2","#dark3"],
      "platforms": [
        { "x":0,"y":550,"width":1800,"height":50 },
        { "x":180,"y":430,"width":130,"height":18 },
        { "x":420,"y":360,"width":140,"height":18 },
        { "x":680,"y":300,"width":150,"height":18 },
        { "x":960,"y":390,"width":130,"height":18 },
        { "x":1200,"y":320,"width":150,"height":18 },
        { "x":1450,"y":420,"width":140,"height":18 }
      ],
      "enemies": [
        { "x":460,"y":332,"type":"patrol","hp":42,"color":"#themeCol","w":26,"h":26 },
        { "x":1500,"y":392,"type":"patrol","hp":42,"color":"#themeCol","w":26,"h":26 },
        { "x":880,"y":260,"type":"flying","hp":30,"color":"#flierCol","w":28,"h":24 }
      ],
      "abilityPickups": [{ "x":720,"y":270,"type":"dash" }],
      "hazards": [
        { "x":340,"y":538,"w":70,"h":12,"type":"spikes" },
        { "x":1280,"y":538,"w":80,"h":12,"type":"spikes" }
      ],
      "savePoints": [{ "x":100,"y":522 }],
      "collectibles": [
        { "x":1230,"y":290,"type":"coin" },
        { "x":1010,"y":360,"type":"health" },
        { "x":1480,"y":390,"type":"lore","text":"1-2 sentence lore fragment" }
      ],
      "breakables": [{ "x":1660,"y":510,"w":40,"h":40,"brokenBy":"dash" }],
      "doors": [
        { "x":20,"y":500,"w":24,"h":50,"toRoom":"r2","toX":1700,"toY":460 },
        { "x":1750,"y":500,"w":24,"h":50,"toRoom":"r4","toX":80,"toY":460,"lockedBy":"shoot" }
      ],
      "teleporters": []
    },
    {
      "id": "r4",
      "name": "boss arena name from biome 4",
      "biome": "biome4",
      "width": 1800, "height": 600,
      "bgColors": ["#dark1","#dark2","#dark3"],
      "platforms": [
        { "x":0,"y":550,"width":1800,"height":50 },
        { "x":200,"y":430,"width":200,"height":18 },
        { "x":600,"y":380,"width":200,"height":18 },
        { "x":1000,"y":380,"width":200,"height":18 },
        { "x":1400,"y":430,"width":200,"height":18 }
      ],
      "enemies": [
        { "x":350,"y":402,"type":"flying","hp":35,"color":"#flierCol","w":28,"h":24 }
      ],
      "abilityPickups": [],
      "hazards": [{ "x":500,"y":538,"w":120,"h":12,"type":"spikes" }],
      "savePoints": [{ "x":100,"y":522 }],
      "collectibles": [
        { "x":920,"y":350,"type":"missile_expansion" },
        { "x":1450,"y":400,"type":"lore","text":"final 1-2 sentence lore fragment revealing the truth" }
      ],
      "breakables": [],
      "doors": [
        { "x":20,"y":500,"w":24,"h":50,"toRoom":"r3","toX":1700,"toY":460 }
      ],
      "teleporters": [{ "x":1700,"y":550,"id":2 }],
      "boss": {
        "x":880,"y":460,"w":80,"h":90,
        "hp":340,"color":"#bossCol",
        "name":"boss name (use one from the bosses list)",
        "phases":3,
        "grantsAbility":"missile"
      }
    }
  ],
  "physicsConfig": { "gravity": 620, "friction": 0.88 },
  "colors": {
    "background": "#darkestBgHex",
    "platform": "#platformColorMatchingMainBiome",
    "player": "#playerColor",
    "enemy": "#enemyColor",
    "accent": "#accentColorFromPalette"
  }
}`;
    }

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

    const [cfg] = await db
      .select()
      .from(modelConfigsTable)
      .where(eq(modelConfigsTable.id, "default"));
    const customKeys: CustomKeys =
      (cfg?.customKeys as CustomKeys | undefined) ?? {};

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

      const response = await getCompletion({
        modelId,
        prompt,
        maxTokens: 16384,
        customKeys,
      });

      if (response.truncated) {
        throw new Error(
          `Stage "${stage}" response was cut off (max_tokens reached). Try a more capable model or contact support.`,
        );
      }

      const rawText = response.text;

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
