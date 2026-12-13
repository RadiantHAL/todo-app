import { z } from "zod";

export const createTodoSchema = z.object({
  todoId: z.coerce.number().int().positive("Select a list first"),
  title: z.string().trim().min(1, "Title is required").max(200),
  description: z.string().trim().max(1000).default(""),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  status: z.enum(["pending", "in_progress", "completed"]).default("pending"),
  dueDate: z.string().optional().nullable(),
  tags: z.array(z.string().trim().min(1)).default([]),
});

export const bulkCreateTodoSchema = z.object({
  items: z.array(createTodoSchema).min(1, "Add at least one task").max(50),
});

export const updateTodoSchema = z.object({
  todoId: z.coerce.number().int().positive("Select a list first").optional(),
  title: z.string().trim().min(1, "Title is required").max(200).optional(),
  description: z.string().trim().max(1000).optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  status: z.enum(["pending", "in_progress", "completed"]).optional(),
  dueDate: z.string().optional().nullable(),
  tags: z.array(z.string().trim().min(1)).optional(),
  completed: z.boolean().optional(),
});

export const boxItemSchema = z.object({
  id: z.number().int(),
  name: z.string(),
});

export const todoItemSchema = z.object({
  id: z.number().int(),
  todoId: z.number().int(),
  boxName: z.string(),
  title: z.string(),
  description: z.string(),
  priority: z.enum(["low", "medium", "high"]),
  status: z.enum(["pending", "in_progress", "completed"]),
  completed: z.boolean(),
  dueDate: z.string().nullable(),
  tags: z.array(z.string()),
});

export type CreateTodoInput = z.infer<typeof createTodoSchema>;
export type UpdateTodoInput = z.infer<typeof updateTodoSchema>;
export type BoxItem = z.infer<typeof boxItemSchema>;
export type TodoItem = z.infer<typeof todoItemSchema>;