import "server-only";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { Role, SessionUser } from "@/lib/session";

/**
 * Accounts come from the AUTH_USERS environment variable, never from source:
 *   AUTH_USERS='[{"email":"a@b.com","name":"A","role":"admin","passwordHash":"scrypt$..."}]'
 * Generate a hash with:  node scripts/hash-password.mjs
 */

interface ConfiguredUser extends SessionUser {
  passwordHash: string;
}

const KEYLEN = 64;

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, KEYLEN);
  // ":" separators and base64url, because "$" is expanded inside .env files.
  return `scrypt:${salt.toString("base64url")}:${hash.toString("base64url")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, saltB64, hashB64] = stored.split(":");
  if (scheme !== "scrypt" || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, "base64url");
  const actual = scryptSync(password, Buffer.from(saltB64, "base64url"), expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

let cache: Map<string, ConfiguredUser> | null | undefined;

function load(): Map<string, ConfiguredUser> | null {
  if (cache !== undefined) return cache;
  const raw = process.env.AUTH_USERS;
  if (!raw) return (cache = null);
  try {
    const list = JSON.parse(raw) as Partial<ConfiguredUser>[];
    const map = new Map<string, ConfiguredUser>();
    for (const u of list) {
      if (!u.email || !u.name || !u.passwordHash || (u.role !== "admin" && u.role !== "restricted")) {
        throw new Error("each user needs email, name, role (admin|restricted) and passwordHash");
      }
      map.set(u.email.toLowerCase(), { email: u.email, name: u.name, role: u.role as Role, passwordHash: u.passwordHash });
    }
    return (cache = map.size ? map : null);
  } catch (e) {
    console.error("AUTH_USERS is invalid:", (e as Error).message);
    return (cache = null);
  }
}

export function authIsConfigured(): boolean {
  return load() !== null;
}

// A fixed throwaway hash so an unknown email costs the same time as a wrong password.
const DUMMY_HASH = hashPassword("not-a-real-password");

export function authenticate(email: string, password: string): SessionUser | null {
  const users = load();
  const user = users?.get(email.toLowerCase());
  const ok = verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) return null;
  return { email: user.email, name: user.name, role: user.role };
}
