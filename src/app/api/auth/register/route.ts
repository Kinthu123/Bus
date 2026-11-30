import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { json, readJson, rethrowDbConflict, withErrors } from "@/lib/api";
import { execute } from "@/lib/db";
import { SESSION_COOKIE, sessionCookieOptions, signSession } from "@/lib/session";
import { RegisterSchema } from "@/lib/validators";

// POST /api/auth/register: public customer sign up, then logged in (spec 0005, AC-1).
// The role is always "customer"; staff accounts are only created by an Admin.
export const POST = withErrors(async (request: Request) => {
  const input = RegisterSchema.parse(await readJson(request));
  const hash = await bcrypt.hash(input.password, 10);
  let id: number;
  try {
    const result = await execute(
      "INSERT INTO users (full_name, email, password_hash, role, phone, is_active) VALUES (?, ?, ?, 'customer', ?, 1)",
      [input.full_name, input.email, hash, input.phone],
    );
    id = result.insertId;
  } catch (error) {
    rethrowDbConflict(error, { duplicate: ["email", "An account with this email already exists."] });
  }

  const token = await signSession({ id, role: "customer", full_name: input.full_name });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, sessionCookieOptions());
  return json(
    {
      user: { id, full_name: input.full_name, email: input.email, role: "customer" },
      redirectTo: "/customer",
    },
    201,
  );
});
