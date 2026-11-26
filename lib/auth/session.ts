import { cookies } from "next/headers";
import { verifyAccessToken } from "../jwt/token";
import { isBlacklistToken } from "../jwt/blacklist";
import { db } from "../db";
import { users } from "../db/schema";
import { eq } from "drizzle-orm";

export async function getSession(){
    const cookieStore = await cookies()
    const token = cookieStore.get("accessToken")?.value
    if(!token)return null
    const isRevoked = await isBlacklistToken(token) 
    if (isRevoked) return null
    const payload = verifyAccessToken(token)
    if(!payload || !payload.id)return null
    const [user] = await db
        .select({
            id:users.id,
            username:users.username,
            email:users.email
        })
        .from(users)
        .where(eq(users.id,Number(payload.id)))
        .limit(1)
    return user || null
}