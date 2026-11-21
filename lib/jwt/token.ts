import jwt from "jsonwebtoken";


const ACCESS_SECRET = process.env.ACCESS_TOKEN_SECRET;
const REFRESH_SECRET = process.env.REFRESH_TOKEN_SECRET;
if (!ACCESS_SECRET || !REFRESH_SECRET) {
  throw new Error("JWT secrets are missing");
}
export function generateAccessToken(payload){
    return jwt.sign(
        {...payload,tokenType:"access"},
        ACCESS_SECRET,
        {expiresIn:"15m"}
    )
}
export function generateRefreshToken(payload){
    return jwt.sign(
        {...payload,tokenType:"refresh"},
        REFRESH_SECRET,
        {expiresIn:"7d"}
    )
}
export function verifyAccessToken(token){
    try{
        const decoded = jwt.verify(token,ACCESS_SECRET)
        if(decoded.tokenType !== "access") return null
        return decoded
    }
    catch{
        return null
    }
}
export function verifyRefreshToken(token){
    try{
        const decoded = jwt.verify(token,REFRESH_SECRET)
        if(decoded.tokenType !== "refresh") return null
        return decoded
    }
    catch{
        return null
    }
}