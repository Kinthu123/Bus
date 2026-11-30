import "server-only";
import { cookies } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import { cache } from "react";
import { query } from "@/lib/db";
import { apiError } from "@/lib/api";
import { SESSION_COOKIE, verifySession } from "@/lib/session";
import type { PublicUser, Role } from "@/lib/types";

/**
 * The logged in user, loaded from the database on every request (spec 0004, AC-7).
 * Returns null when there is no valid token or the user is missing or disabled.
 * The JWT role claim is never trusted for access; the database row is.
 */
export const getCurrentUser = cache(async (): Promise<PublicUser | null> => {
  const store = await cookies();
  const claims = await verifySession(store.get(SESSION_COOKIE)?.value);
  if (!claims) return null;
  const rows = await query<PublicUser>(
    "SELECT id, full_name, email, role, phone, is_active, created_at, updated_at FROM users WHERE id = ? LIMIT 1",
    [Number(claims.sub)],
  );
  const user = rows[0];
  if (!user || !user.is_active) return null;
  return user;
});

/** For pages and layouts: redirect to login when logged out, render the 403 page when the role is wrong. */
export async function requirePageUser(roles: Role[], currentPath = "/"): Promise<PublicUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(currentPath)}`);
  if (!roles.includes(user.role)) forbidden();
  return user;
}

/** For route handlers: 401 when logged out, 403 when the role is not allowed. */
export async function requireApiUser(roles: Role[]): Promise<PublicUser> {
  const user = await getCurrentUser();
  if (!user) apiError(401, "Not logged in");
  if (!roles.includes(user.role)) apiError(403, "Access denied");
  return user;
}
