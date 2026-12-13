import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth/getCurrentUser";
import { db } from "@/lib/db";
import { todo, todos } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { updateTodoSchema } from "@/lib/validations/todo";

function parseId(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const todoItemId = parseId(id);
  if (!todoItemId) {
    return NextResponse.json({ error: "Invalid todo ID" }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = updateTodoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0].message },
      { status: 400 }
    );
  }

  const data = { ...parsed.data };

  if (data.todoId !== undefined) {
    const [targetBox] = await db
      .select({ id: todos.id })
      .from(todos)
      .where(and(eq(todos.id, data.todoId), eq(todos.userId, userId)))
      .limit(1);

    if (!targetBox) {
      return NextResponse.json({ error: "List not found" }, { status: 404 });
    }
  }

  if (typeof data.completed === "boolean" && !data.status) {
    data.status = data.completed ? "completed" : "pending";
  } else if (data.status) {
    data.completed = data.status === "completed";
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "No fields to update" }, { status: 400 });
  }

  const [updated] = await db
    .update(todo)
    .set(data)
    .where(and(eq(todo.id, todoItemId), eq(todo.userId, userId)))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Todo not found" }, { status: 404 });
  }

  return NextResponse.json({ todo: updated });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const todoItemId = parseId(id);
  if (!todoItemId) {
    return NextResponse.json({ error: "Invalid todo ID" }, { status: 400 });
  }

  const [deleted] = await db
    .delete(todo)
    .where(and(eq(todo.id, todoItemId), eq(todo.userId, userId)))
    .returning();

  if (!deleted) {
    return NextResponse.json({ error: "Todo not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}