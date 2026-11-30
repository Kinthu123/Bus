import { jwtVerify, SignJWT } from "jose";
import type { Role } from "@/lib/types";

// JWT helpers with no database access, so they work in src/proxy.ts and in route handlers (spec 0004).

export const SESSION_COOKIE = "busgo_session";
export const SESSION_HOURS = 8;
export const SESSION_MAX_AGE = SESSION_HOURS * 60 * 60; // seconds

export interface SessionClaims {
  sub: string; // user id
  role: Role;
  name: string;
}

function secretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET is missing or shorter than 32 characters. Set it in .env.local.");
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(user: { id: number; role: Role; full_name: string }): Promise<string> {
  return new SignJWT({ role: user.role, name: user.full_name })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(user.id))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_HOURS}h`)
    .sign(secretKey());
}

/** Returns the claims for a valid, unexpired token, otherwise null (expired, tampered, or missing). */
export async function verifySession(token: string | undefined): Promise<SessionClaims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    if (typeof payload.sub !== "string") return null;
    if (payload.role !== "admin" && payload.role !== "seller" && payload.role !== "customer") return null;
    return { sub: payload.sub, role: payload.role, name: String(payload.name ?? "") };
  } catch {
    return null;
  }
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  };
}

/** Where each role lands after login. */
export function dashboardFor(role: Role): string {
  return role === "admin" ? "/admin" : role === "seller" ? "/seller" : "/customer";
}
