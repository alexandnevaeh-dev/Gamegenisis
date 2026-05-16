import { Router } from "express";
import { eq, and } from "drizzle-orm";
import { db, stageOutputsTable, generationJobsTable } from "@workspace/db";
import {
  TriggerGenerationBody,
  RegenerateStageBody,
  UpdateStageOutputBody,
} from "@workspace/api-zod";
import { runGeneration } from "../lib/generation-service";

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

function serializeStage(s: typeof stageOutputsTable.$inferSelect) {
  return {
    ...s,
    content: s.content as Record<string, unknown> | null,
    modelUsed: s.modelUsed ?? null,
    promptSeed: s.promptSeed ?? null,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
  };
}

router.post(
  "/projects/:projectId/generate",
  async (req, res): Promise<void> => {
    const projectId = Array.isArray(req.params.projectId)
      ? req.params.projectId[0]
      : req.params.projectId;
    const parsed = TriggerGenerationBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const { stages, modelOverrides } = parsed.data;

    for (const stage of stages) {
      await db
        .update(stageOutputsTable)
        .set({ status: "generating" })
        .where(
          and(
            eq(stageOutputsTable.projectId, projectId),
            eq(stageOutputsTable.stage, stage),
          ),
        );
    }

    const [job] = await db
      .insert(generationJobsTable)
      .values({
        projectId,
        stage: stages[0],
        status: "queued",
        progress: 0,
      })
      .returning();

    setImmediate(() => {
      runGeneration(
        job.id,
        projectId,
        stages,
        (modelOverrides as Record<string, string>) ?? undefined,
      ).catch(() => {});
    });

    res.status(202).json(serializeJob(job));
  },
);

router.get("/projects/:projectId/stages", async (req, res): Promise<void> => {
  const projectId = Array.isArray(req.params.projectId)
    ? req.params.projectId[0]
    : req.params.projectId;
  const stages = await db
    .select()
    .from(stageOutputsTable)
    .where(eq(stageOutputsTable.projectId, projectId));
  res.json(stages.map(serializeStage));
});

router.get(
  "/projects/:projectId/stages/:stage",
  async (req, res): Promise<void> => {
    const projectId = Array.isArray(req.params.projectId)
      ? req.params.projectId[0]
      : req.params.projectId;
    const stage = Array.isArray(req.params.stage)
      ? req.params.stage[0]
      : req.params.stage;
    const [output] = await db
      .select()
      .from(stageOutputsTable)
      .where(
        and(
          eq(stageOutputsTable.projectId, projectId),
          eq(stageOutputsTable.stage, stage),
        ),
      );
    if (!output) {
      res.status(404).json({ error: "Stage output not found" });
      return;
    }
    res.json(serializeStage(output));
  },
);

router.patch(
  "/projects/:projectId/stages/:stage",
  async (req, res): Promise<void> => {
    const projectId = Array.isArray(req.params.projectId)
      ? req.params.projectId[0]
      : req.params.projectId;
    const stage = Array.isArray(req.params.stage)
      ? req.params.stage[0]
      : req.params.stage;
    const parsed = UpdateStageOutputBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const [updated] = await db
      .update(stageOutputsTable)
      .set({ content: parsed.data.content, status: "edited", updatedAt: new Date() })
      .where(
        and(
          eq(stageOutputsTable.projectId, projectId),
          eq(stageOutputsTable.stage, stage),
        ),
      )
      .returning();
    if (!updated) {
      res.status(404).json({ error: "Stage not found" });
      return;
    }
    res.json(serializeStage(updated));
  },
);

router.post(
  "/projects/:projectId/stages/:stage/regenerate",
  async (req, res): Promise<void> => {
    const projectId = Array.isArray(req.params.projectId)
      ? req.params.projectId[0]
      : req.params.projectId;
    const stage = Array.isArray(req.params.stage)
      ? req.params.stage[0]
      : req.params.stage;
    const parsed = RegenerateStageBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const [job] = await db
      .insert(generationJobsTable)
      .values({ projectId, stage, status: "queued", progress: 0 })
      .returning();

    const overrides = parsed.data.modelId
      ? { [stage]: parsed.data.modelId }
      : undefined;

    setImmediate(() => {
      runGeneration(job.id, projectId, [stage], overrides).catch(() => {});
    });

    res.status(202).json(serializeJob(job));
  },
);

export default router;
