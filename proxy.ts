import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Proxy (Next 16's replacement for middleware.ts). Scoped to /backstage only.
 *
 * Responsibilities:
 *  1. Refresh the Supabase staff session cookie on every Backstage request.
 *  2. OPTIMISTIC gate: redirect signed-out visitors to /backstage/login.
 *
 * This is NOT the authorization layer. Next docs: proxy is for optimistic
 * checks only, and Server Functions aren't covered if a matcher changes.
 * Every Backstage page and Server Action must call `requireStaff()`
 * (lib/server/auth.ts), and RLS enforces it again in Postgres.
 */

const PUBLIC_BACKSTAGE = ["/backstage/login", "/backstage/signup", "/backstage/auth", "/backstage/reset", "/backstage/invite"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_BACKSTAGE.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let response = NextResponse.next({ request });

  if (!url || !key) {
    // Supabase not configured: Backstage can't authenticate anyone.
    if (isPublic) return response;
    const login = new URL("/backstage/login", request.url);
    login.searchParams.set("reason", "unconfigured");
    return NextResponse.redirect(login);
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
      },
    },
  });

  // getClaims() verifies the JWT (signature + expiry). Don't trust getSession() here.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);

  if (!signedIn && !isPublic) {
    const login = new URL("/backstage/login", request.url);
    login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }
  if (signedIn && (pathname === "/backstage/login" || pathname === "/backstage/signup")) {
    return NextResponse.redirect(new URL("/backstage", request.url));
  }

  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = {
  matcher: ["/backstage/:path*"],
};
