import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth/getCurrentUser";
import { db } from "@/lib/db";
import { todo, todos } from "@/lib/db/schema";
import { and, desc, eq, inArray } from "drizzle-orm";
import { bulkCreateTodoSchema, createTodoSchema } from "@/lib/validations/todo";

export async function GET() {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json(
      { error: "Session expired. Please sign out and sign in again." },
      { status: 401 }
    );
  }

  const boxes = await db.query.todos.findMany({
    where: eq(todos.userId, userId),
    orderBy: [desc(todos.createdAt)],
    with: { items: true },
  });

  return NextResponse.json({ boxes });
}

export async function POST(req: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) {
      return NextResponse.json(
        { error: "Session expired. Please sign out and sign in again." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    // Case 1: Multiple Tasks ({ items: [...] })
    if (Array.isArray(body?.items)) {
      const parsed = bulkCreateTodoSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0].message },
          { status: 400 }
        );
      }

      // Verify all target boxes belong to this user
      const targetBoxIds = [...new Set(parsed.data.items.map((item) => item.todoId))];
      const ownedBoxes = await db
        .select({ id: todos.id })
        .from(todos)
        .where(and(inArray(todos.id, targetBoxIds), eq(todos.userId, userId)));

      if (ownedBoxes.length !== targetBoxIds.length) {
        return NextResponse.json({ error: "List not found" }, { status: 404 });
      }

      const created = await db
        .insert(todo)
        .values(
          parsed.data.items.map((item) => ({
            userId,
            todoId: item.todoId,
            title: item.title,
            description: item.description,
            priority: item.priority,
            status: item.status,
            completed: item.status === "completed",
            dueDate: item.dueDate || null,
            tags: item.tags,
          }))
        )
        .returning();

      return NextResponse.json({ todos: created }, { status: 201 });
    }

    // Case 2: Single Task
    const parsed = createTodoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const [box] = await db
      .select({ id: todos.id })
      .from(todos)
      .where(and(eq(todos.id, d.todoId), eq(todos.userId, userId)))
      .limit(1);

    if (!box) {
      return NextResponse.json({ error: "List not found" }, { status: 404 });
    }

    const [created] = await db
      .insert(todo)
      .values({
        userId,
        todoId: d.todoId,
        title: d.title,
        description: d.description,
        priority: d.priority,
        status: d.status,
        completed: d.status === "completed",
        dueDate: d.dueDate || null,
        tags: d.tags,
      })
      .returning();

    return NextResponse.json({ todo: created, todos: [created] }, { status: 201 });
  } catch (error) {
    console.error("Create Todo Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}