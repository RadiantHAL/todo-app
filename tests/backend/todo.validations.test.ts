import { describe, it, expect } from "vitest";
import {
  createTodoSchema,
  bulkCreateTodoSchema,
  updateTodoSchema,
} from "@/lib/validations/todo";

describe("todo validation schemas", () => {
  it("validates a single todo with defaults", () => {
    const parsed = createTodoSchema.safeParse({
      todoId: 1,
      title: "  Write tests  ",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.title).toBe("Write tests");
      expect(parsed.data.priority).toBe("medium");
      expect(parsed.data.status).toBe("pending");
      expect(parsed.data.tags).toEqual([]);
    }
  });

  it("rejects empty title or non-positive todoId", () => {
    expect(createTodoSchema.safeParse({ todoId: 0, title: "Task" }).success).toBe(false);
    expect(createTodoSchema.safeParse({ todoId: 1, title: "   " }).success).toBe(false);
  });

  it("validates bulkCreateTodoSchema and rejects empty items", () => {
    expect(bulkCreateTodoSchema.safeParse({ items: [] }).success).toBe(false);
    expect(
      bulkCreateTodoSchema.safeParse({
        items: [
          { todoId: 1, title: "One" },
          { todoId: 1, title: "Two" },
        ],
      }).success
    ).toBe(true);
  });

  it("allows partial updates in updateTodoSchema", () => {
    const parsed = updateTodoSchema.safeParse({ completed: true, priority: "high" });
    expect(parsed.success).toBe(true);
  });
});
