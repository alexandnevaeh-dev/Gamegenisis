import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, gameBiblesTable } from "@workspace/db";
import { UpsertGameBibleBody } from "@workspace/api-zod";

const router = Router();

function serializeBible(b: typeof gameBiblesTable.$inferSelect) {
  return {
    ...b,
    content: b.content as Record<string, unknown>,
    lockedAt: b.lockedAt ? b.lockedAt.toISOString() : null,
    createdAt: b.createdAt.toISOString(),
    updatedAt: b.updatedAt.toISOString(),
  };
}

router.get("/projects/:projectId/bible", async (req, res): Promise<void> => {
  const projectId = Array.isArray(req.params.projectId)
    ? req.params.projectId[0]
    : req.params.projectId;
  const [bible] = await db
    .select()
    .from(gameBiblesTable)
    .where(eq(gameBiblesTable.projectId, projectId));
  if (!bible) {
    res.status(404).json({ error: "Game bible not found" });
    return;
  }
  res.json(serializeBible(bible));
});

router.put("/projects/:projectId/bible", async (req, res): Promise<void> => {
  const projectId = Array.isArray(req.params.projectId)
    ? req.params.projectId[0]
    : req.params.projectId;
  const parsed = UpsertGameBibleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const existing = await db
    .select()
    .from(gameBiblesTable)
    .where(eq(gameBiblesTable.projectId, projectId));

  const lockedAt =
    parsed.data.locked ? new Date() : existing[0]?.lockedAt ?? null;

  if (existing.length > 0) {
    const [updated] = await db
      .update(gameBiblesTable)
      .set({
        title: parsed.data.title,
        tagline: parsed.data.tagline,
        content: parsed.data.content,
        version: (existing[0].version ?? 1) + 1,
        lockedAt,
        updatedAt: new Date(),
      })
      .where(eq(gameBiblesTable.projectId, projectId))
      .returning();
    res.json(serializeBible(updated));
  } else {
    const [created] = await db
      .insert(gameBiblesTable)
      .values({
        projectId,
        title: parsed.data.title,
        tagline: parsed.data.tagline,
        content: parsed.data.content,
        version: 1,
        lockedAt,
      })
      .returning();
    res.json(serializeBible(created));
  }
});

export default router;
