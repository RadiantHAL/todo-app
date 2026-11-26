import crypto from "crypto";
import jwt from "jsonwebtoken";
import { db } from "../db";
import { tokenBlackList } from "../db/schema";
import { eq, lt } from "drizzle-orm";
function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}
export async function blacklistToken(token: string) {
  try {
    const decoded = (jwt.decode(token) as { exp?: number }) || null;
    if (!decoded || !decoded.exp) return;
    const expiresAt = new Date(decoded.exp * 1000);
    const tokenHash = hashToken(token);
    await db
      .insert(tokenBlackList)
      .values({
        tokenHash,
        expiresAt,
      })
      .onConflictDoNothing();
  } catch (error) {
    console.error("Failed to blacklist token:", error);
  }
}
export async function isBlacklistToken(token: string): Promise<boolean> {
  try {
    const tokenHash = hashToken(token);
    const [revoked] = await db
      .select({ id: tokenBlackList.id })
      .from(tokenBlackList)
      .where(eq(tokenBlackList.tokenHash, tokenHash))
      .limit(1);
    return Boolean(revoked);
  } catch (error) {
    console.error("Failed to check blacklist:", error);
    return false;
  }
}
export async function cleanupExpiredBlacklist() {
    await db.delete(tokenBlackList).where(lt(tokenBlackList.expiresAt,new Date()))
}