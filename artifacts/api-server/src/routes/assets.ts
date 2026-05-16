import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, assetsTable } from "@workspace/db";

const router = Router();

function serializeAsset(a: typeof assetsTable.$inferSelect) {
  return {
    ...a,
    stage: a.stage ?? null,
    mimeType: a.mimeType ?? null,
    sizeBytes: a.sizeBytes ?? null,
    metadata: a.metadata as Record<string, unknown> | null,
    createdAt: a.createdAt.toISOString(),
  };
}

router.get("/projects/:projectId/assets", async (req, res): Promise<void> => {
  const projectId = Array.isArray(req.params.projectId)
    ? req.params.projectId[0]
    : req.params.projectId;
  const assets = await db
    .select()
    .from(assetsTable)
    .where(eq(assetsTable.projectId, projectId));
  res.json(assets.map(serializeAsset));
});

router.get(
  "/projects/:projectId/assets/:assetId",
  async (req, res): Promise<void> => {
    const assetId = Array.isArray(req.params.assetId)
      ? req.params.assetId[0]
      : req.params.assetId;
    const [asset] = await db
      .select()
      .from(assetsTable)
      .where(eq(assetsTable.id, assetId));
    if (!asset) {
      res.status(404).json({ error: "Asset not found" });
      return;
    }
    res.json(serializeAsset(asset));
  },
);

router.delete(
  "/projects/:projectId/assets/:assetId",
  async (req, res): Promise<void> => {
    const assetId = Array.isArray(req.params.assetId)
      ? req.params.assetId[0]
      : req.params.assetId;
    await db.delete(assetsTable).where(eq(assetsTable.id, assetId));
    res.sendStatus(204);
  },
);

export default router;
