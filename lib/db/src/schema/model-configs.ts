import { pgTable, text, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const modelConfigsTable = pgTable("model_configs", {
  id: text("id").primaryKey().default("default"),
  assignments: jsonb("assignments").notNull().default({}),
  customKeys: jsonb("custom_keys").notNull().default({}),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertModelConfigSchema = createInsertSchema(modelConfigsTable).omit({
  updatedAt: true,
});
export type InsertModelConfig = z.infer<typeof insertModelConfigSchema>;
export type ModelConfig = typeof modelConfigsTable.$inferSelect;
