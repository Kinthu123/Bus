import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { z } from "zod";
import { query } from "@/lib/db";
import { apiError, json, readJson, withErrors } from "@/lib/api";
import { dashboardFor, SESSION_COOKIE, sessionCookieOptions, signSession } from "@/lib/session";
import type { User } from "@/lib/types";

const LoginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
  next: z.string().optional(),
});

// POST /api/auth/login (spec 0004, AC-1, AC-2)
export const POST = withErrors(async (request: Request) => {
  const { email, password, next } = LoginSchema.parse(await readJson(request));

  const rows = await query<User>("SELECT * FROM users WHERE email = ? LIMIT 1", [email]);
  const user = rows[0];
  // Same message for unknown email and wrong password, so nobody learns which emails exist.
  const valid = user ? await bcrypt.compare(password, user.password_hash) : false;
  if (!user || !valid) apiError(401, "Invalid email or password");
  if (!user.is_active) apiError(403, "Your account is disabled. Contact an admin.");

  const token = await signSession(user);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, sessionCookieOptions());

  const home = dashboardFor(user.role);
  // Only follow `next` when it stays inside this role's area (no open redirects).
  const redirectTo = next && next.startsWith(home) && !next.startsWith("//") ? next : home;

  return json({
    user: { id: user.id, full_name: user.full_name, email: user.email, role: user.role },
    redirectTo,
  });
});
