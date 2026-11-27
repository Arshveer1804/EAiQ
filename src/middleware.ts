import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_NAME, GUEST_USER, isOpenAccess, verifySession } from "@/lib/session";
import { safeRedirect } from "@/lib/safeRedirect";
import { hit } from "@/lib/rateLimit";

const PUBLIC_PATHS = ["/login", "/api/auth/login", "/favicon.ico"];

// Routes that call the Claude API and cost money.
const CLAUDE_PATHS = [
  "/api/chat",
  "/api/search",
  "/api/assessments/",
  "/api/portfolio-rationalization/",
  "/api/enterprise-architecture",
  "/agents/kpmg-dice/api/ai",
];

// Restricted accounts cannot reach Agent Forge or these endpoints. The
// assessment narrative degrades to a deterministic template on a 403.
const RESTRICTED_BLOCKED_API = ["/api/chat", "/api/assessments/"];

function isPublic(pathname: string) {
  return (
    PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/")) ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/fonts")
  );
}

const startsWithAny = (pathname: string, list: string[]) => list.some((p) => pathname.startsWith(p));

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const open = isOpenAccess();

  // Temporary open access: nobody needs to sign in, so /login just continues on.
  if (open && pathname === "/login") {
    return NextResponse.redirect(new URL(safeRedirect(req.nextUrl.searchParams.get("redirect")), req.url));
  }

  if (isPublic(pathname)) return NextResponse.next();

  // The signature and expiry are verified here, so a hand-made cookie is rejected.
  const session = await verifySession(req.cookies.get(COOKIE_NAME)?.value);
  const user = session ?? (open ? GUEST_USER : null);

  if (!user) {
    if (pathname.startsWith("/api/") || pathname.includes("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
    }
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("redirect", pathname + search);
    return NextResponse.redirect(loginUrl);
  }

  if (user.role === "restricted") {
    if (startsWithAny(pathname, RESTRICTED_BLOCKED_API)) {
      return NextResponse.json({ error: "Not available for this account" }, { status: 403 });
    }
    if (pathname.startsWith("/forge")) {
      const deniedUrl = new URL("/marketplace", req.url);
      deniedUrl.searchParams.set("denied", "forge");
      return NextResponse.redirect(deniedUrl);
    }
  }

  // Per-user cap on anything that spends Claude credits.
  if (startsWithAny(pathname, CLAUDE_PATHS)) {
    const r = hit(`ai:${user.email.toLowerCase()}`, 30, 60_000);
    if (!r.ok) {
      return NextResponse.json(
        { error: "Too many requests. Please slow down." },
        { status: 429, headers: { "Retry-After": String(r.retryAfter) } },
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
