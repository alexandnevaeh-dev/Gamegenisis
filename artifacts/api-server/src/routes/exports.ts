import { Router } from "express";
import { eq, desc } from "drizzle-orm";
import { db, exportBuildsTable } from "@workspace/db";
import { CreateExportBody } from "@workspace/api-zod";

const router = Router();

function serializeExport(e: typeof exportBuildsTable.$inferSelect) {
  return {
    ...e,
    artifactUrl: e.artifactUrl ?? null,
    logs: e.logs ?? null,
    easBuildId: e.easBuildId ?? null,
    appVersion: e.appVersion ?? null,
    errorMessage: e.errorMessage ?? null,
    createdAt: e.createdAt.toISOString(),
    updatedAt: e.updatedAt.toISOString(),
  };
}

router.get(
  "/projects/:projectId/exports",
  async (req, res): Promise<void> => {
    const projectId = Array.isArray(req.params.projectId)
      ? req.params.projectId[0]
      : req.params.projectId;
    const exports = await db
      .select()
      .from(exportBuildsTable)
      .where(eq(exportBuildsTable.projectId, projectId))
      .orderBy(desc(exportBuildsTable.createdAt));
    res.json(exports.map(serializeExport));
  },
);

router.post(
  "/projects/:projectId/exports",
  async (req, res): Promise<void> => {
    const projectId = Array.isArray(req.params.projectId)
      ? req.params.projectId[0]
      : req.params.projectId;
    const parsed = CreateExportBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const [build] = await db
      .insert(exportBuildsTable)
      .values({
        projectId,
        buildType: parsed.data.buildType,
        status: "queued",
        appVersion: parsed.data.appVersion ?? "1.0.0",
        logs:
          "Build queued. Configure EAS credentials to start Android builds.",
      })
      .returning();

    setImmediate(async () => {
      await new Promise((r) => setTimeout(r, 3000));
      await db
        .update(exportBuildsTable)
        .set({
          status: "building",
          logs:
            "Build started. Note: Android APK export requires EAS CLI setup with valid credentials. Run: npx eas build --platform android --profile " +
            parsed.data.buildType,
        })
        .where(eq(exportBuildsTable.id, build.id));
    });

    res.status(202).json(serializeExport(build));
  },
);

router.get(
  "/projects/:projectId/exports/:exportId",
  async (req, res): Promise<void> => {
    const exportId = Array.isArray(req.params.exportId)
      ? req.params.exportId[0]
      : req.params.exportId;
    const [build] = await db
      .select()
      .from(exportBuildsTable)
      .where(eq(exportBuildsTable.id, exportId));
    if (!build) {
      res.status(404).json({ error: "Export build not found" });
      return;
    }
    res.json(serializeExport(build));
  },
);

export default router;
