import bcrypt from "bcryptjs";
import { json, readJson, rethrowDbConflict, withErrors } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { listUsers } from "@/lib/catalog";
import { execute } from "@/lib/db";
import { UserCreateSchema } from "@/lib/validators";

// GET /api/users: Admin only (scope 12). password_hash is never selected.
export const GET = withErrors(async () => {
  await requireApiUser(["admin"]);
  return json({ users: await listUsers() });
});

// POST /api/users: Admin creates an Admin, Ticket Seller, or Customer account (spec 0005, AC-10).
export const POST = withErrors(async (request: Request) => {
  await requireApiUser(["admin"]);
  const u = UserCreateSchema.parse(await readJson(request));
  const hash = await bcrypt.hash(u.password, 10);
  try {
    const result = await execute(
      "INSERT INTO users (full_name, email, password_hash, role, phone, is_active) VALUES (?, ?, ?, ?, ?, ?)",
      [u.full_name, u.email, hash, u.role, u.phone || null, u.is_active ? 1 : 0],
    );
    return json({ id: result.insertId }, 201);
  } catch (error) {
    rethrowDbConflict(error, { duplicate: ["email", "A user with this email already exists."] });
  }
});
