import { NextRequest, NextResponse } from "next/server";
import bcryptjs from 'bcryptjs'
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq, or } from "drizzle-orm";
import { cookies } from "next/headers";
import { generateAccessToken, generateRefreshToken } from "@/lib/jwt/token";
import {z} from "zod"

const registerSchema = z.object({
    username:z
    .string({error:"Username are required"})
    .trim()
    .min(3,"Username must be at least 3 characters")
    .max(30,"Username must be at most 30 characters")
    .regex(/^[a-zA-Z0-9_.]+$/,"Username can only contain letters, numbers, underscores, and hyphens"),
    email:z
    .string({error:"Email are required"})
    .trim()
    .toLowerCase()
    .email("Invalid email address"),
    password:z
    .string({error:"Password are required"})
    .min(8,"Password must be least 8 characters")
    .max(100,"Password must be under 100 characters")
})

export async function POST(req:NextRequest){
    try{
    const rawBody = await req.json()
    const body = registerSchema.safeParse(rawBody)
    if(!body.success){
        const error = body.error.issues[0].message
        return NextResponse.json({error},{status:401})
    }
    const {username,email,password} = body.data
    const userExist = await db.select().from(users).where(or(eq(users.email,email),eq(users.username,username))).limit(1)
    if(userExist.length>0){
        return NextResponse.json({error:"User already exists"},{status:409})
    }
    const hashPassword = await bcryptjs.hash(password,12)
    const [user] = await db.insert(users).values({
        username,
        email,
        password:hashPassword
    }).returning({
        id:users.id,
        username:users.username,
        email:users.email
    })
    const payload = {
        id:String(user.id),
        email:user.email
    }
    const accessToken = generateAccessToken(payload)
    const refreshToken = generateRefreshToken(payload)
    const cookieStore = await cookies();
    const isProduction = process.env.NODE_ENV === "production";
    cookieStore.set("accessToken",accessToken,{
        httpOnly:true,
        secure:isProduction,
        sameSite:"lax",
        maxAge:60*15,
        path:"/"
        
    })
    cookieStore.set("refreshToken",refreshToken,{
        httpOnly:true,
        secure:isProduction,
        sameSite:"lax",
        maxAge:60*60*24*7,
        path:"/"
    })
    return NextResponse.json(
        {
            success:true,
            message:"Registration successful",
            user
        }
    )
}catch(error){
    console.error("API Error:", error);
    return NextResponse.json(
        { error: "Internal Server Error" },
        { status: 500 }
    )
}
}