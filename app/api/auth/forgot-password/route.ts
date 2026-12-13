import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { forgotPasswordSchema } from "@/lib/validations/auth";
import { getRedis } from "@/lib/redis";
import { sendOtpEmail } from "@/lib/mail";

const OTP_TTL_SECONDS = 600; // 10 minutes
const COOLDOWN_SECONDS = 60; // 1 minute between requests

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { email, theme } = parsed.data;
    const redis = getRedis();

    try {
      if (redis.status === "wait") {
        await redis.connect();
      }
    } catch (connErr) {
      console.error("Redis connection failed:", connErr);
      return NextResponse.json(
        { error: "Redis is unavailable. Start Docker services (docker-compose up -d)." },
        { status: 503 }
      );
    }

    const cooldownKey = `pwd_otp_cooldown:${email}`;
    const onCooldown = await redis.get(cooldownKey);
    if (onCooldown) {
      return NextResponse.json(
        { error: "Please wait 60 seconds before requesting another OTP." },
        { status: 429 }
      );
    }

    const [user] = await db
      .select({ id: users.id, password: users.password })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (user && user.password) {
      const otp = crypto.randomInt(100000, 1000000).toString();
      const hash = crypto.createHash("sha256").update(otp).digest("hex");

      const otpKey = `pwd_otp:${email}`;
      await redis.set(
        otpKey,
        JSON.stringify({ hash, userId: user.id, attempts: 0 }),
        "EX",
        OTP_TTL_SECONDS
      );
      await redis.set(cooldownKey, "1", "EX", COOLDOWN_SECONDS);

      try {
        await sendOtpEmail(email, otp, theme);
      } catch (mailErr) {
        console.error("Send OTP Email Error:", mailErr);
        await redis.del(otpKey, cooldownKey);
        const detail =
          process.env.NODE_ENV !== "production" && mailErr instanceof Error
            ? ` (${mailErr.message})`
            : "";
        return NextResponse.json(
          {
            error: `Failed to send OTP email${detail}. Check BREVO_API_KEY and BREVO_SENDER_EMAIL settings.`,
          },
          { status: 503 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      message: "If an account exists with that email, a 6-digit OTP has been sent.",
    });
  } catch (error) {
    console.error("Forgot Password Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
