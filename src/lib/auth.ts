import { COOKIE_NAME, verifySession, type Role, type SessionUser } from "@/lib/session";

export { COOKIE_NAME };
export type { Role, SessionUser };

// Server-component helper (Node runtime). Verifies the signature and expiry,
// so a hand-made cookie yields null rather than a user.
export async function getSessionUser(): Promise<SessionUser | null> {
  const { cookies } = await import("next/headers");
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  return verifySession(token);
}
