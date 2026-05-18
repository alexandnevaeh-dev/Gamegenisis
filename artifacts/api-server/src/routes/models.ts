import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, modelConfigsTable } from "@workspace/db";
import { SaveModelConfigBody } from "@workspace/api-zod";
import { AVAILABLE_MODELS } from "../lib/ai-providers";

const router = Router();

// Fields stored in customKeys that are NOT secrets (no masking needed).
const PUBLIC_FIELDS = new Set([
  "anthropicBaseUrl",
  "openaiBaseUrl",
  "geminiBaseUrl",
  "openrouterBaseUrl",
]);

const MASK_TOKEN = "••••";

function maskValue(value: string): string {
  const v = value ?? "";
  if (v.length <= 4) return MASK_TOKEN;
  return `${MASK_TOKEN}${v.slice(-4)}`;
}

function maskKeys(
  keys: Record<string, string> | undefined | null,
): Record<string, string> {
  if (!keys) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(keys)) {
    if (typeof v !== "string" || v.length === 0) continue;
    out[k] = PUBLIC_FIELDS.has(k) ? v : maskValue(v);
  }
  return out;
}

/**
 * Merge incoming key changes with existing stored keys. Values that look like
 * a returned mask (start with MASK_TOKEN) are treated as "unchanged" and the
 * existing value is preserved. Empty strings delete the key.
 */
function mergeCustomKeys(
  existing: Record<string, string>,
  incoming: Record<string, string> | undefined,
): Record<string, string> {
  if (!incoming) return existing;
  const merged: Record<string, string> = { ...existing };
  for (const [k, raw] of Object.entries(incoming)) {
    const v = (raw ?? "").trim();
    if (v === "") {
      delete merged[k];
      continue;
    }
    if (v.startsWith(MASK_TOKEN)) {
      // Client echoed the masked value — keep what we have.
      continue;
    }
    merged[k] = v;
  }
  return merged;
}

router.get("/models", async (_req, res): Promise<void> => {
  // The list is static for the process lifetime; let clients cache briefly.
  res.set("cache-control", "public, max-age=300");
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
    customKeys: maskKeys(config.customKeys as Record<string, string>),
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

  const prevKeys =
    (existing[0]?.customKeys as Record<string, string> | undefined) ?? {};
  const mergedKeys = mergeCustomKeys(prevKeys, parsed.data.customKeys);

  if (existing.length > 0) {
    const [updated] = await db
      .update(modelConfigsTable)
      .set({
        assignments: parsed.data.assignments,
        customKeys: mergedKeys,
      })
      .where(eq(modelConfigsTable.id, "default"))
      .returning();
    res.json({
      ...updated,
      assignments: updated.assignments as Record<string, string>,
      customKeys: maskKeys(updated.customKeys as Record<string, string>),
      updatedAt: updated.updatedAt.toISOString(),
    });
  } else {
    const [created] = await db
      .insert(modelConfigsTable)
      .values({
        id: "default",
        assignments: parsed.data.assignments,
        customKeys: mergedKeys,
      })
      .returning();
    res.json({
      ...created,
      assignments: created.assignments as Record<string, string>,
      customKeys: maskKeys(created.customKeys as Record<string, string>),
      updatedAt: created.updatedAt.toISOString(),
    });
  }
});

export default router;
