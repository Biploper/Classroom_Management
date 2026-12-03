import {
  pgTable, pgEnum, uuid, varchar, text, integer, timestamp,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("user_role", ["student", "teacher"]);

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash"), // nullable: Google users won't have one
  name: varchar("name", { length: 120 }).notNull(),
  role: roleEnum("role").notNull(),
  age: integer("age"),
  phone: varchar("phone", { length: 20 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  avatarUrl: text("avatar_url"),
});

export const studentProfiles = pgTable("student_profiles", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  section: varchar("section", { length: 20 }).notNull(),
  course: varchar("course", { length: 120 }).notNull(),
});