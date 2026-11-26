import { blacklistToken } from "@/lib/jwt/blacklist";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function POST(){
    try{
        const cookieStore = await cookies();
        const accessToken = cookieStore.get("accessToken")?.value
        const refreshToken = cookieStore.get("refreshToken")?.value
        if(accessToken){
            await blacklistToken(accessToken)
        }
        if(refreshToken){
            await blacklistToken(refreshToken)
        }
        const isProduction = process.env.NODE_ENV === "production";
        cookieStore.set("accessToken","", {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      maxAge: 0,
      path: "/",
    })
        cookieStore.set("refreshToken","", {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      maxAge: 0,
      path: "/",
    });
    return NextResponse.json(
          {
            success: true,
            message: "Logout successful",
        })
    }catch(error){
        console.error("Logout Error:", error);
    return NextResponse.json(
        { error: "Internal Server Error" },
        { status: 500 }
    )
    }
}