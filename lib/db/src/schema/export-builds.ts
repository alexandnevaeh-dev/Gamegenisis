import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const exportBuildsTable = pgTable("export_builds", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  projectId: text("project_id").notNull(),
  buildType: text("build_type").notNull(),
  status: text("status").notNull().default("queued"),
  artifactUrl: text("artifact_url"),
  logs: text("logs"),
  easBuildId: text("eas_build_id"),
  appVersion: text("app_version"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertExportBuildSchema = createInsertSchema(exportBuildsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertExportBuild = z.infer<typeof insertExportBuildSchema>;
export type ExportBuild = typeof exportBuildsTable.$inferSelect;
