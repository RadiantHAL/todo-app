import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { blacklistToken, isBlacklistToken } from "@/lib/jwt/blacklist";
import { generateAccessToken, generateRefreshToken, verifyAccessToken } from "@/lib/jwt/token";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function POST(){
    try{
         const cookieStore = await cookies();
         const oldRefrehsToken = cookieStore.get("refreshToken")?.value
         if(!oldRefrehsToken){
            return NextResponse.json(
                {error:"Refresh token missing" },
                { status: 401 }
            )
         }
         const isRevoked = await isBlacklistToken(oldRefrehsToken) 
             if(isRevoked){
                 return NextResponse.json({error:"Token has been revoked. Please log in again."},{status:401})
             }
        const payload = verifyAccessToken(oldRefrehsToken)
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
            {error:"User no longer exists"},
            {status:404}
        )
    }
    await blacklistToken(oldRefrehsToken)
    const tokenPayload = {
        id:String(user.id),
        email:user.email
    }
    const newAccessToken = generateAccessToken(tokenPayload)
    const newRefreshToken = generateRefreshToken(tokenPayload)
    const isProduction = process.env.NODE_ENV === "production";
    cookieStore.set("accessToken", newAccessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      maxAge: 60 * 15,
      path: "/",
    });
    cookieStore.set("refreshToken",newRefreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });
    return NextResponse.json({success:true,message:"Tokens refreshed successfully"})
    }catch (error) {
    console.error("Refresh Token Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
}
}