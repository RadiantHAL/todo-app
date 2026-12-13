import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { relations } from "drizzle-orm";

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("name").notNull(),
  email: text("email").notNull().unique(),
  password: text("password"), // nullable so Google OAuth users work
  image: text("image"),
});

// 1. `todos` = Box / Collection (e.g., Office, Home)
export const todos = sqliteTable("todos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

// 2. `todo` = Individual task inside a box (has `user_id` and `todo_id`)
export const todo = sqliteTable("todo", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  todoId: integer("todo_id")
    .notNull()
    .references(() => todos.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  completed: integer("completed", { mode: "boolean" }).notNull().default(false),
  priority: text("priority").$type<"low" | "medium" | "high">().notNull().default("medium"),
  status: text("status").$type<"pending" | "in_progress" | "completed">().notNull().default("pending"),
  dueDate: text("due_date"),
  tags: text("tags", { mode: "json" }).$type<string[]>().notNull().default([]),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

// 3. `password_reset_tokens` = Hashed one-time tokens for password resets
export const passwordResetTokens = sqliteTable("password_reset_tokens", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

// Drizzle Relations
export const todosRelations = relations(todos, ({ many }) => ({
  items: many(todo),
}));

export const todoRelations = relations(todo, ({ one }) => ({
  box: one(todos, {
    fields: [todo.todoId],
    references: [todos.id],
  }),
}));

export type TodoBox = typeof todos.$inferSelect;
export type Todo = typeof todo.$inferSelect;