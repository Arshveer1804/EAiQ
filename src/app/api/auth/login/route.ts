import { NextResponse } from "next/server";
import { authIsConfigured, authenticate } from "@/lib/users";
import { GUEST_USER, isOpenAccess, sessionCookie, signSession } from "@/lib/session";
import { clear, hit } from "@/lib/rateLimit";

export const runtime = "nodejs";

const WINDOW = 15 * 60 * 1000;
const json = (body: unknown, status: number, headers?: Record<string, string>) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

export async function POST(req: Request) {
  // Temporary open access: no password needed, and no session cookie either.
  if (isOpenAccess()) return json({ ok: true, user: GUEST_USER }, 200);

  if (!authIsConfigured()) {
    console.error("Sign-in attempted but AUTH_USERS is not configured");
    return json({ error: "Sign-in is not configured" }, 503);
  }

  let email = "";
  let password = "";
  try {
    const body = await req.json();
    if (typeof body?.email === "string") email = body.email.trim();
    if (typeof body?.password === "string") password = body.password;
  } catch {
    return json({ error: "Invalid request" }, 400);
  }
  if (!email || !password || email.length > 254 || password.length > 200) {
    return json({ error: "Invalid credentials" }, 401);
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const perAccount = `login:${ip}:${email.toLowerCase()}`;
  const a = hit(perAccount, 8, WINDOW);
  const b = hit(`login-ip:${ip}`, 40, WINDOW);
  if (!a.ok || !b.ok) {
    const retry = String(Math.max(a.retryAfter, b.retryAfter));
    return json({ error: "Too many attempts. Try again later." }, 429, { "Retry-After": retry });
  }

  const user = authenticate(email, password);
  if (!user) return json({ error: "Invalid credentials" }, 401);

  let token: string;
  try {
    token = await signSession(user);
  } catch (e) {
    // Most likely SESSION_SECRET is missing in production. Say so in the server
    // log (Vercel > Logs) but keep the response generic.
    console.error("Could not create a session:", (e as Error).message);
    return json({ error: "Sign-in is temporarily unavailable. Please contact your administrator." }, 503);
  }

  clear(perAccount);
  const res = json({ ok: true, user }, 200);
  res.cookies.set(sessionCookie(token));
  return res;
}
