import { NextRequest, NextResponse } from "next/server";
import { getSessionFromHeaders } from "@/lib/domain/services/auth.service";
import { checkFlood, clientIpFrom, FLOOD_LIMITS } from "@/lib/domain/services/flood-shield.service";

const authPaths = ["/sign-in", "/sign-up"];
const publicPaths = ["/sign-in", "/sign-up"];

function matchesPath(pathname: string, paths: string[]) {
  return paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Flood shield: before anything touches the database. Dev-server internals are exempt.
  if (!pathname.startsWith("/_next/")) {
    const isWrite = request.method !== "GET" && request.method !== "HEAD";
    const blockedMs = checkFlood(clientIpFrom(request.headers), isWrite);
    if (blockedMs > 0) {
      return new NextResponse("Too many requests. Slow down and try again in a minute.", {
        status: 429,
        headers: { "Retry-After": String(Math.ceil(blockedMs / 1000)), "Cache-Control": "no-store" },
      });
    }
    if (isWrite && Number(request.headers.get("content-length") ?? 0) > FLOOD_LIMITS.MAX_BODY_BYTES) {
      return new NextResponse("Request too large.", { status: 413 });
    }
  }

  if (pathname.startsWith("/api/auth")) {
    return NextResponse.next();
  }

  const session = await getSessionFromHeaders(request.headers);

  if (session && request.method === "GET" && matchesPath(pathname, authPaths)) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // API routes answer 401 instead of redirecting a fetch() to the sign-in page.
  if (!session && pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  // Only page loads are redirected. Server Actions POST to the page URL; redirecting them
  // makes the browser replay the POST on /sign-in, which fails. They check the session
  // themselves (AAA) and answer code "UNAUTHENTICATED".
  const isPageLoad = request.method === "GET" || request.method === "HEAD";
  if (!session && isPageLoad && !matchesPath(pathname, publicPaths)) {
    const signInUrl = new URL("/sign-in", request.url);
    signInUrl.searchParams.set("callbackURL", pathname);
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
