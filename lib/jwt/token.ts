import jwt, { JwtPayload } from "jsonwebtoken";

const ACCESS_SECRET = process.env.ACCESS_TOKEN_SECRET;
const REFRESH_SECRET = process.env.REFRESH_TOKEN_SECRET;

function getSecrets() {
  if (!ACCESS_SECRET || !REFRESH_SECRET) {
    throw new Error("JWT secrets are missing");
  }
  return { ACCESS_SECRET, REFRESH_SECRET };
}

export interface AppJwtPayload extends JwtPayload {
  tokenType?: "access" | "refresh";
  id?: string | number;
  email?: string;
  [key: string]: unknown;
}

export type TokenInput = Record<string, unknown> | string | number;

function formatPayload(payload: TokenInput): Record<string, unknown> {
  if (typeof payload === "object" && payload !== null && !Array.isArray(payload)) {
    return payload as Record<string, unknown>;
  }
  return { id: payload };
}

export function generateAccessToken(payload: TokenInput) {
  const { ACCESS_SECRET } = getSecrets();
  return jwt.sign(
    { ...formatPayload(payload), tokenType: "access" },
    ACCESS_SECRET,
    { expiresIn: "15m" }
  );
}

export function generateRefreshToken(payload: TokenInput) {
  const { REFRESH_SECRET } = getSecrets();
  return jwt.sign(
    { ...formatPayload(payload), tokenType: "refresh" },
    REFRESH_SECRET,
    { expiresIn: "7d" }
  );
}

export function verifyAccessToken(token: string): AppJwtPayload | null {
  try {
    const { ACCESS_SECRET } = getSecrets();
    const decoded = jwt.verify(token, ACCESS_SECRET) as AppJwtPayload;
    if (typeof decoded === "string" || decoded.tokenType !== "access") return null;
    return decoded;
  } catch {
    return null;
  }
}

export function verifyRefreshToken(token: string): AppJwtPayload | null {
  try {
    const { REFRESH_SECRET } = getSecrets();
    const decoded = jwt.verify(token, REFRESH_SECRET) as AppJwtPayload;
    if (typeof decoded === "string" || decoded.tokenType !== "refresh") return null;
    return decoded;
  } catch {
    return null;
  }
}
