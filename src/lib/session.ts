/**
 * Signed session tokens.
 *
 * Uses only Web Crypto so it runs in both the Edge middleware and Node route
 * handlers. A token is `base64url(payload).base64url(HMAC-SHA256(payload))`;
 * it cannot be forged or altered without SESSION_SECRET, and it expires.
 */

export const COOKIE_NAME = "eaiq_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours

export type Role = "admin" | "restricted";
const ROLES: Role[] = ["admin", "restricted"];

export interface SessionUser {
  email: string;
  name: string;
  role: Role;
}

interface SessionClaims extends SessionUser {
  iat: number;
  exp: number;
}

/**
 * TEMPORARY open access. While OPEN_ACCESS is anything other than "false", no
 * sign-in is required: visitors are treated as this guest. Set OPEN_ACCESS=false
 * (and SESSION_SECRET) in the environment to require sign-in again.
 */
export const GUEST_USER: SessionUser = { email: "guest@eaiq.local", name: "Guest", role: "admin" };

export function isOpenAccess(): boolean {
  return process.env.OPEN_ACCESS !== "false";
}

// Deterministic so the Edge middleware and Node routes agree in local dev.
// Never used in production: there SESSION_SECRET is mandatory.
const DEV_SECRET = "eaiq-dev-only-secret-do-not-use-in-production-0000";

function getSecret(): string {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV !== "production") return DEV_SECRET;
  throw new Error("SESSION_SECRET must be set to a random string of at least 32 characters");
}

const enc = new TextEncoder();

function toB64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64Url(s: string): Uint8Array<ArrayBuffer> {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
  const padded = b64 + "===".slice((b64.length + 3) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function key(): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", enc.encode(getSecret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function signSession(user: SessionUser, now = Date.now()): Promise<string> {
  const iat = Math.floor(now / 1000);
  const claims: SessionClaims = { email: user.email, name: user.name, role: user.role, iat, exp: iat + SESSION_TTL_SECONDS };
  const body = toB64Url(enc.encode(JSON.stringify(claims)));
  const sig = await crypto.subtle.sign("HMAC", await key(), enc.encode(body));
  return `${body}.${toB64Url(new Uint8Array(sig))}`;
}

/** Returns the user only if the signature is valid and the token has not expired. */
export async function verifySession(token: string | undefined | null, now = Date.now()): Promise<SessionUser | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  try {
    // crypto.subtle.verify compares in constant time.
    const ok = await crypto.subtle.verify("HMAC", await key(), fromB64Url(sig), enc.encode(body));
    if (!ok) return null;
    const c = JSON.parse(new TextDecoder().decode(fromB64Url(body))) as Partial<SessionClaims>;
    if (typeof c.exp !== "number" || c.exp < Math.floor(now / 1000)) return null;
    if (typeof c.email !== "string" || typeof c.name !== "string" || !ROLES.includes(c.role as Role)) return null;
    return { email: c.email, name: c.name, role: c.role as Role };
  } catch {
    return null;
  }
}

export function sessionCookie(token: string) {
  return {
    name: COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}
