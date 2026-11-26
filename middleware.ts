
import { NextRequest, NextResponse } from "next/server";
const protectedRoutes = ["/dashboard", "/profile", "/settings"];
const authRoutes = ["/login", "/register"];
export async function middleware(req:NextRequest){
    const {pathname} =req.nextUrl
    const accessToken = req.cookies.get("accessToken")?.value
    const refreshToken = req.cookies.get("refreshToken")?.value
    const isAuthenticated = Boolean(accessToken || refreshToken)
    const isProtectedRoute = protectedRoutes.some((route)=>pathname.startsWith(route))
    const isAuthRoute = authRoutes.some((route)=>pathname.startsWith(route))
    if(isProtectedRoute && !isAuthRoute){
        const loginUrl = new URL('/login',req.url)
        loginUrl.searchParams.set("from",pathname)
        return NextResponse.json(loginUrl)
    }
    if (isAuthRoute && isAuthenticated) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    return NextResponse.next()
}
export const config = {
    matcher:[
        "/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)",
    ]
}
