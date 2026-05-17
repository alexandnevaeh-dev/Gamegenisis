import app from "./app";
import { logger } from "./lib/logger";
import { db, generationJobsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

async function cleanupOrphanedJobs(): Promise<void> {
  try {
    const result = await db
      .update(generationJobsTable)
      .set({
        status: "failed",
        errorMessage: "Server restarted while job was in progress. Please retry.",
        currentStep: "Failed",
      })
      .where(eq(generationJobsTable.status, "running"))
      .returning({ id: generationJobsTable.id });

    if (result.length > 0) {
      logger.warn(
        { count: result.length, jobIds: result.map((r) => r.id) },
        "Marked orphaned running jobs as failed on startup",
      );
    }
  } catch (err) {
    logger.error({ err }, "Failed to clean up orphaned jobs on startup");
  }
}

cleanupOrphanedJobs().then(() => {
  app.listen(port, (err) => {
    if (err) {
      logger.error({ err }, "Error listening on port");
      process.exit(1);
    }

    logger.info({ port }, "Server listening");
  });
});
