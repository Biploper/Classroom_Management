import { pgTable, integer, text, timestamp, uuid, unique } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { users } from "./user_schema.js";

export const assignments = pgTable("assignments", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  title: text("title").notNull(),
  description: text("description"),
  subject: text("subject").notNull().default("General"),
  course: text("course").notNull().default("General"),
  // e.g. {"A","B"}; stored uppercase
  sections: text("sections").array().notNull().default(sql`'{}'::text[]`),
  due_date: timestamp("due_date", { withTimezone: true, mode: "date" }),
  created_at: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
});

export const assignmentSubmissions = pgTable(
  "assignment_submissions",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    assignmentId: integer("assignment_id").notNull().references(() => assignments.id, { onDelete: "cascade" }),
    completedAt: timestamp("completed_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (t) => [unique("uq_submission_user_assignment").on(t.userId, t.assignmentId)]
);