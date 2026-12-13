import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth/getCurrentUser";
import { db } from "@/lib/db";
import { todos } from "@/lib/db/schema";

export async function POST(req: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) {
      return NextResponse.json(
        { error: "Session expired. Please sign out and sign in again." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const name =
      typeof body?.name === "string" && body.name.trim()
        ? body.name.trim()
        : "Untitled list";

    const [box] = await db
      .insert(todos)
      .values({
        userId,
        name,
      })
      .returning();

    return NextResponse.json({ box }, { status: 201 });
  } catch (error) {
    console.error("Create Box Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
