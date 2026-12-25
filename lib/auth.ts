import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
const secret = new TextEncoder().encode(process.env.AUTH_SECRET || "development-only-change-this-secret-32");
export async function hashPassword(password: string) { return bcrypt.hash(password, 12); }
export async function verifyPassword(password: string, hash: string) { return bcrypt.compare(password, hash); }
export async function createSession(user: { id: string; role: string }) {
  const token = await new SignJWT({ role: user.role }).setProtectedHeader({ alg: "HS256" }).setSubject(user.id).setIssuedAt().setExpirationTime("7d").sign(secret);
  (await cookies()).set("prima_session", token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });
}
export async function currentUser() {
  const token = (await cookies()).get("prima_session")?.value;
  if (!token) return null;
  try { const { payload } = await jwtVerify(token, secret); return { id: String(payload.sub), role: String(payload.role) }; } catch { return null; }
}
export async function requireUser() { const u = await currentUser(); if (!u) throw new Error("UNAUTHENTICATED"); return u; }
