import { NextRequest, NextResponse } from "next/server";
import bcryptjs from "bcryptjs";
import { eq, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { registerSchema } from "@/lib/validations/auth";

export async function POST(req: NextRequest) {
  try {
    const result = registerSchema.safeParse(await req.json());
    if (!result.success) {
      return NextResponse.json(
        { error: result.error.issues[0].message },
        { status: 400 }                       
      );
    }

    const { username, email, password } = result.data;

    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(or(eq(users.email, email), eq(users.username, username)))
      .limit(1);

    if (existing) {
      return NextResponse.json(
        { error: "Username or email already in use" },
        { status: 409 }
      );
    }

    const [user] = await db
      .insert(users)
      .values({
        username,
        email,
        password: await bcryptjs.hash(password, 12),
      })
      .returning({ id: users.id, username: users.username, email: users.email });

    
    return NextResponse.json(
      { success: true, message: "Registration successful", user },
      { status: 201 }
    );
  } catch (error) {
    console.error("Register Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}