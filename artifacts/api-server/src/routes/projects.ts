import { Router } from "express";
import { eq, desc } from "drizzle-orm";
import {
  db,
  projectsTable,
  stageOutputsTable,
  generationJobsTable,
  assetsTable,
  exportBuildsTable,
} from "@workspace/db";
import {
  CreateProjectBody,
  UpdateProjectBody,
} from "@workspace/api-zod";

const router = Router();

function serializeProject(p: typeof projectsTable.$inferSelect) {
  return {
    ...p,
    completedStages: p.completedStages ?? [],
    totalAssets: p.totalAssets ?? 0,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

router.get("/projects", async (_req, res): Promise<void> => {
  const projects = await db
    .select()
    .from(projectsTable)
    .orderBy(desc(projectsTable.createdAt));
  res.json(projects.map(serializeProject));
});

router.post("/projects", async (req, res): Promise<void> => {
  const parsed = CreateProjectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [project] = await db
    .insert(projectsTable)
    .values({
      name: parsed.data.name,
      theme: parsed.data.theme,
      artStyle: parsed.data.artStyle,
      tone: parsed.data.tone,
      difficulty: parsed.data.difficulty,
      inspiration: parsed.data.inspiration,
      platform: parsed.data.platform,
      preferredMechanics: parsed.data.preferredMechanics,
    })
    .returning();
  res.status(201).json(serializeProject(project));
});

router.get("/projects/:projectId", async (req, res): Promise<void> => {
  const projectId = Array.isArray(req.params.projectId)
    ? req.params.projectId[0]
    : req.params.projectId;
  const [project] = await db
    .select()
    .from(projectsTable)
    .where(eq(projectsTable.id, projectId));
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }
  res.json(serializeProject(project));
});

router.patch("/projects/:projectId", async (req, res): Promise<void> => {
  const projectId = Array.isArray(req.params.projectId)
    ? req.params.projectId[0]
    : req.params.projectId;
  const parsed = UpdateProjectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [project] = await db
    .update(projectsTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(projectsTable.id, projectId))
    .returning();
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }
  res.json(serializeProject(project));
});

router.delete("/projects/:projectId", async (req, res): Promise<void> => {
  const projectId = Array.isArray(req.params.projectId)
    ? req.params.projectId[0]
    : req.params.projectId;
  await db.delete(projectsTable).where(eq(projectsTable.id, projectId));
  res.sendStatus(204);
});

router.get(
  "/projects/:projectId/summary",
  async (req, res): Promise<void> => {
    const projectId = Array.isArray(req.params.projectId)
      ? req.params.projectId[0]
      : req.params.projectId;
    const [project] = await db
      .select()
      .from(projectsTable)
      .where(eq(projectsTable.id, projectId));
    if (!project) {
      res.status(404).json({ error: "Project not found" });
      return;
    }
    const [stages, jobs, assets, exports] = await Promise.all([
      db
        .select()
        .from(stageOutputsTable)
        .where(eq(stageOutputsTable.projectId, projectId)),
      db
        .select()
        .from(generationJobsTable)
        .where(eq(generationJobsTable.projectId, projectId))
        .orderBy(desc(generationJobsTable.createdAt)),
      db
        .select()
        .from(assetsTable)
        .where(eq(assetsTable.projectId, projectId)),
      db
        .select()
        .from(exportBuildsTable)
        .where(eq(exportBuildsTable.projectId, projectId)),
    ]);
    const stageMap: Record<string, string> = {};
    for (const s of stages) stageMap[s.stage] = s.status;
    res.json({
      id: project.id,
      name: project.name,
      status: project.status,
      stages: stageMap,
      assetCount: assets.length,
      jobCount: jobs.length,
      exportCount: exports.length,
      lastJobAt: jobs[0]?.createdAt?.toISOString() ?? null,
    });
  },
);

export default router;
