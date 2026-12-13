import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { verifyOtpSchema } from "@/lib/validations/auth";
import { getRedis } from "@/lib/redis";

const MAX_ATTEMPTS = 5;
const RESET_SESSION_TTL_SECONDS = 600; // 10 minutes

interface StoredOtpRecord {
  hash: string;
  userId: number;
  attempts: number;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = verifyOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { email, otp } = parsed.data;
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

    const otpKey = `pwd_otp:${email}`;
    const raw = await redis.get(otpKey);
    if (!raw) {
      return NextResponse.json(
        { error: "OTP has expired or was not found" },
        { status: 400 }
      );
    }

    const record = JSON.parse(raw) as StoredOtpRecord;
    if (record.attempts >= MAX_ATTEMPTS) {
      await redis.del(otpKey);
      return NextResponse.json(
        { error: "Too many invalid attempts. Please request a new OTP." },
        { status: 429 }
      );
    }

    const candidateHash = crypto.createHash("sha256").update(otp).digest("hex");
    const isMatch = crypto.timingSafeEqual(
      Buffer.from(candidateHash, "hex"),
      Buffer.from(record.hash, "hex")
    );

    if (!isMatch) {
      record.attempts += 1;
      if (record.attempts >= MAX_ATTEMPTS) {
        await redis.del(otpKey);
        return NextResponse.json(
          { error: "Too many invalid attempts. Please request a new OTP." },
          { status: 429 }
        );
      }
      await redis.set(otpKey, JSON.stringify(record), "KEEPTTL");
      return NextResponse.json(
        { error: `Invalid OTP (${MAX_ATTEMPTS - record.attempts} attempts left)` },
        { status: 400 }
      );
    }

    await redis.del(otpKey, `pwd_otp_cooldown:${email}`);

    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetTokenHash = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    await redis.set(
      `pwd_reset:${resetTokenHash}`,
      JSON.stringify({ userId: record.userId }),
      "EX",
      RESET_SESSION_TTL_SECONDS
    );

    return NextResponse.json({ success: true, resetToken });
  } catch (error) {
    console.error("Verify OTP Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
