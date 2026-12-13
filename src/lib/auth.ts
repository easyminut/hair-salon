import { cookies } from "next/headers";
import { sqlOne } from "./db";

const SECRET = process.env.AUTH_SECRET || "dev";

export type Session = {
  id: string;
  role: string;
  name: string;
  phone: string;
  salon_id: string | null;
  professional_id?: string | null;
};

async function hmac(data: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(data)
  );
  return Buffer.from(sig).toString("base64url");
}

export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
    key,
    256
  );
  return `pbkdf2$${Buffer.from(salt).toString("base64")}$${Buffer.from(bits).toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [a, saltB64, hashB64] = stored.split("$");
  if (a !== "pbkdf2") return false;
  const salt = Buffer.from(saltB64, "base64");
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
    key,
    256
  );
  return Buffer.from(bits).toString("base64") === hashB64;
}

export function homeForRole(role: string) {
  if (role === "OWNER") return "/owner";
  if (role === "CUSTOMER") return "/me";
  return "/staff";
}

export async function sessionToken(s: Session) {
  const payload = Buffer.from(JSON.stringify(s)).toString("base64url");
  const sig = await hmac(payload);
  return `${payload}.${sig}`;
}

export function cookieOpts(secure: boolean) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
    secure,
  };
}

export async function setSession(s: Session) {
  const jar = await cookies();
  jar.set("salon_session", await sessionToken(s), cookieOpts(false));
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete("salon_session");
}

export async function getSession(): Promise<Session | null> {
  const jar = await cookies();
  const raw = jar.get("salon_session")?.value;
  if (!raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig) return null;
  const expect = await hmac(payload);
  if (expect !== sig) return null;
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString()) as Session;
  } catch {
    return null;
  }
}

export async function requireRole(roles: string[]) {
  const s = await getSession();
  if (!s || !roles.includes(s.role)) return null;
  if (s.role === "STYLIST" && !s.professional_id) {
    const p = await sqlOne<{ id: string }>(
      "select id from professionals where user_id = $1",
      [s.id]
    );
    if (p) s.professional_id = p.id;
  }
  return s;
}
