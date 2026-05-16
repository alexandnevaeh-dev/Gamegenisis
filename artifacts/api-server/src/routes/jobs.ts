import { Router } from "express";
import { eq, desc } from "drizzle-orm";
import { db, generationJobsTable } from "@workspace/db";

const router = Router();

function serializeJob(j: typeof generationJobsTable.$inferSelect) {
  return {
    ...j,
    currentStep: j.currentStep ?? null,
    errorMessage: j.errorMessage ?? null,
    modelUsed: j.modelUsed ?? null,
    createdAt: j.createdAt.toISOString(),
    updatedAt: j.updatedAt.toISOString(),
  };
}

router.get("/projects/:projectId/jobs", async (req, res): Promise<void> => {
  const projectId = Array.isArray(req.params.projectId)
    ? req.params.projectId[0]
    : req.params.projectId;
  const jobs = await db
    .select()
    .from(generationJobsTable)
    .where(eq(generationJobsTable.projectId, projectId))
    .orderBy(desc(generationJobsTable.createdAt));
  res.json(jobs.map(serializeJob));
});

router.get("/jobs/:jobId", async (req, res): Promise<void> => {
  const jobId = Array.isArray(req.params.jobId)
    ? req.params.jobId[0]
    : req.params.jobId;
  const [job] = await db
    .select()
    .from(generationJobsTable)
    .where(eq(generationJobsTable.id, jobId));
  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }
  res.json(serializeJob(job));
});

export default router;
