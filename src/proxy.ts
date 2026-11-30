import { NextResponse, type NextRequest } from "next/server";
import { dashboardFor, SESSION_COOKIE, verifySession } from "@/lib/session";

// Page guard (spec 0004, AC-4, AC-5, AC-9). Verifies the JWT only, no database:
// the authoritative user check runs again in the role layouts and in every API handler.
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const claims = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);

  // "/", "/login", "/register": send logged in users to their dashboard, logged out "/" to login.
  if (pathname === "/" || pathname === "/login" || pathname === "/register") {
    if (claims) return NextResponse.redirect(new URL(dashboardFor(claims.role), request.url));
    if (pathname === "/") return NextResponse.redirect(new URL("/login", request.url));
    return NextResponse.next();
  }

  // Protected areas: logged out visitors go to login and come back afterwards.
  if (!claims) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname + search);
    const response = NextResponse.redirect(login);
    // Clear an expired or tampered cookie so the browser stops sending it.
    if (request.cookies.has(SESSION_COOKIE)) response.cookies.delete(SESSION_COOKIE);
    return response;
  }

  // Admins do not sell: send them back to their own dashboard.
  // A Seller or Customer opening /admin/* (or a Customer opening /seller/*) is let through,
  // so that area's layout renders the 403 "Access denied" page (specs 0004 and 0005).
  if (pathname.startsWith("/seller") && claims.role === "admin") {
    return NextResponse.redirect(new URL("/admin", request.url));
  }
  // Staff never use the customer area: send them to their own dashboard (spec 0005, AC-3).
  if (pathname.startsWith("/customer") && claims.role !== "customer") {
    return NextResponse.redirect(new URL(dashboardFor(claims.role), request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/register", "/admin/:path*", "/seller/:path*", "/customer/:path*"],
};
