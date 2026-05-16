import { pgTable, text, timestamp, jsonb, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const stageOutputsTable = pgTable("stage_outputs", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  projectId: text("project_id").notNull(),
  stage: text("stage").notNull(),
  status: text("status").notNull().default("pending"),
  content: jsonb("content"),
  modelUsed: text("model_used"),
  promptSeed: text("prompt_seed"),
  version: integer("version").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertStageOutputSchema = createInsertSchema(stageOutputsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertStageOutput = z.infer<typeof insertStageOutputSchema>;
export type StageOutput = typeof stageOutputsTable.$inferSelect;
