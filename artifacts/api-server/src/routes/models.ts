import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, modelConfigsTable } from "@workspace/db";
import { SaveModelConfigBody } from "@workspace/api-zod";

const router = Router();

const AVAILABLE_MODELS = [
  {
    id: "claude-sonnet-4-6",
    provider: "anthropic",
    name: "Claude Sonnet 4.6",
    capabilities: ["planner", "narrative", "world", "code", "audio", "assets"],
    isDefault: true,
    requiresKey: false,
  },
  {
    id: "claude-opus-4-7",
    provider: "anthropic",
    name: "Claude Opus 4.7",
    capabilities: ["planner", "narrative", "world", "code"],
    isDefault: false,
    requiresKey: false,
  },
  {
    id: "claude-haiku-4-5",
    provider: "anthropic",
    name: "Claude Haiku 4.5",
    capabilities: ["planner", "narrative", "world", "assets"],
    isDefault: false,
    requiresKey: false,
  },
];

router.get("/models", async (_req, res): Promise<void> => {
  res.json(AVAILABLE_MODELS);
});

router.get("/models/config", async (_req, res): Promise<void> => {
  const [config] = await db
    .select()
    .from(modelConfigsTable)
    .where(eq(modelConfigsTable.id, "default"));
  if (!config) {
    res.json({
      id: "default",
      assignments: {
        concept: "claude-sonnet-4-6",
        bible: "claude-sonnet-4-6",
        story: "claude-sonnet-4-6",
        characters: "claude-sonnet-4-6",
        world: "claude-sonnet-4-6",
        mechanics: "claude-sonnet-4-6",
        audio: "claude-haiku-4-5",
        assets: "claude-haiku-4-5",
        prototype: "claude-sonnet-4-6",
      },
      customKeys: {},
      updatedAt: new Date().toISOString(),
    });
    return;
  }
  res.json({
    ...config,
    assignments: config.assignments as Record<string, string>,
    customKeys: config.customKeys as Record<string, string>,
    updatedAt: config.updatedAt.toISOString(),
  });
});

router.put("/models/config", async (req, res): Promise<void> => {
  const parsed = SaveModelConfigBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const existing = await db
    .select()
    .from(modelConfigsTable)
    .where(eq(modelConfigsTable.id, "default"));

  if (existing.length > 0) {
    const [updated] = await db
      .update(modelConfigsTable)
      .set({
        assignments: parsed.data.assignments,
        customKeys: parsed.data.customKeys ?? {},
      })
      .where(eq(modelConfigsTable.id, "default"))
      .returning();
    res.json({
      ...updated,
      assignments: updated.assignments as Record<string, string>,
      customKeys: updated.customKeys as Record<string, string>,
      updatedAt: updated.updatedAt.toISOString(),
    });
  } else {
    const [created] = await db
      .insert(modelConfigsTable)
      .values({
        id: "default",
        assignments: parsed.data.assignments,
        customKeys: parsed.data.customKeys ?? {},
      })
      .returning();
    res.json({
      ...created,
      assignments: created.assignments as Record<string, string>,
      customKeys: created.customKeys as Record<string, string>,
      updatedAt: created.updatedAt.toISOString(),
    });
  }
});

export default router;
