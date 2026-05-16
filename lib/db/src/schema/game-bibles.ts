import { pgTable, text, timestamp, jsonb, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const gameBiblesTable = pgTable("game_bibles", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  projectId: text("project_id").notNull(),
  title: text("title"),
  tagline: text("tagline"),
  content: jsonb("content").notNull().default({}),
  version: integer("version").notNull().default(1),
  lockedAt: timestamp("locked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertGameBibleSchema = createInsertSchema(gameBiblesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertGameBible = z.infer<typeof insertGameBibleSchema>;
export type GameBible = typeof gameBiblesTable.$inferSelect;
