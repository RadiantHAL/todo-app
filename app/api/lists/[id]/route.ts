import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth/getCurrentUser";
import { db } from "@/lib/db";
import { todos } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";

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
  const boxId = parseId(id);
  if (!boxId) {
    return NextResponse.json({ error: "Invalid list ID" }, { status: 400 });
  }

  const { name } = await req.json().catch(() => ({}));
  if (typeof name !== "string" || !name.trim()) {
    return NextResponse.json({ error: "List name is required" }, { status: 400 });
  }

  const [updated] = await db
    .update(todos)
    .set({ name: name.trim() })
    .where(and(eq(todos.id, boxId), eq(todos.userId, userId)))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "List not found" }, { status: 404 });
  }

  return NextResponse.json({ box: updated });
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
  const boxId = parseId(id);
  if (!boxId) {
    return NextResponse.json({ error: "Invalid list ID" }, { status: 400 });
  }

  const [deleted] = await db
    .delete(todos)
    .where(and(eq(todos.id, boxId), eq(todos.userId, userId)))
    .returning();

  if (!deleted) {
    return NextResponse.json({ error: "List not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}