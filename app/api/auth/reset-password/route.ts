import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import bcryptjs from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { resetPasswordSchema } from "@/lib/validations/auth";
import { getRedis } from "@/lib/redis";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { token, password } = parsed.data;
    const redis = getRedis();

    try {
      if (redis.status === "wait") {
        await redis.connect();
      }
    } catch (connErr) {
      console.error("Redis connection failed:", connErr);
      return NextResponse.json(
        { error: "Redis is unavailable. Start Docker services (docker compose up -d)." },
        { status: 503 }
      );
    }

    const resetTokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const resetKey = `pwd_reset:${resetTokenHash}`;
    const raw = await redis.get(resetKey);

    if (!raw) {
      return NextResponse.json(
        { error: "Reset session has expired. Please verify your OTP again." },
        { status: 400 }
      );
    }

    const { userId } = JSON.parse(raw) as { userId: number };
    const hashedPassword = await bcryptjs.hash(password, 12);

    await db
      .update(users)
      .set({ password: hashedPassword })
      .where(eq(users.id, userId));

    await redis.del(resetKey);

    return NextResponse.json({
      success: true,
      message: "Password reset successful. You can now sign in.",
    });
  } catch (error) {
    console.error("Reset Password Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
