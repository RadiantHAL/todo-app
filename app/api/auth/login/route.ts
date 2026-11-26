import z from "zod";
import { NextResponse } from "next/server";
import { users } from "@/lib/db/schema";
import { db } from "@/lib/db";
import { eq, or } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { generateAccessToken, generateRefreshToken } from "@/lib/jwt/token";
import { cookies } from "next/headers";

const registerSchema = z.object({
  identifier: z
    .string({ error: "Username or email are required" })
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(30, "Username must be at most 30 characters"),
  password: z
    .string({ error: "Password is required" })
    .trim()
    .min(6, "Password must be at least 6 characters")
    .max(100, "Password must be at most 100 characters"),
});
export async function POST(req: Request) {
  try{
    const rawBody = await req.json();
    const body = registerSchema.safeParse(rawBody);
    if (!body.success) {
      return NextResponse.json({ message: body.error.issues }, { status: 400 });
    }
    const { identifier, password } = body.data;
    const [user] = await db
    .select()
    .from(users)
    .where(
      or(
        eq(users.username, identifier),
        eq(users.email, identifier.toLowerCase()),
      ),
    )
    .limit(1);
    if (!user) {
      return NextResponse.json(
        { message: "Invalid credentials" },
        { status: 401 },
      );
    }
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return NextResponse.json(
        { message: "Invalid credentials" },
        { status: 401 },
      );
    }
    const accessToken = generateAccessToken(user.id);
    const refreshToken = generateRefreshToken(user.id);
    const cookieStore = await cookies();
    const isProduction = process.env.NODE_ENV === "production";
    cookieStore.set("accessToken", accessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      maxAge: 60 * 15,
      path: "/",
    });
    cookieStore.set("refreshToken", refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });
    return NextResponse.json(
      {
        success: true,
        message: "Login successful",
        user: { id: user.id, username: user.username, email: user.email },
      },
      { status: 200 },
    );
  }
  catch(error){
    console.error("API Error:", error);
    return NextResponse.json(
        { error: "Internal Server Error" },
        { status: 500 }
    )
  }
}
