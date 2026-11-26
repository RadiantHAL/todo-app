import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { isBlacklistToken } from "@/lib/jwt/blacklist";
import { verifyAccessToken } from "@/lib/jwt/token";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("accessToken")?.value
    if(!token){
        return NextResponse.json({error:"Unauthorized"},{status:401})
    }
    const isRevoked = await isBlacklistToken(token) 
    if(isRevoked){
        return NextResponse.json({error:"Token has been revoked. Please log in again."},{status:401})
    }
    const payload = verifyAccessToken(token)
    if(!payload || payload.id){
        return NextResponse.json(
            {error:"Invalid or expired access token"},
            {status:401}
        )
    }
    const [user] = await db
    .select({
        id:users.id,
        username:users.username,
        email:users.email
    })
    .from(users)
    .where(eq(users.id,Number(payload.id)))
    .limit(1)
    if(!user){
        return NextResponse.json(
            {error:"User not found"},
            {status:404}
        )
    }
    return NextResponse.json({
        success:true,
        user,
    })
  } catch (error) {
    console.error("Get Me Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
