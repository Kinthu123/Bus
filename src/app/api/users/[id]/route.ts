import bcrypt from "bcryptjs";
import { apiError, json, parseId, readJson, rethrowDbConflict, withErrors } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { execute } from "@/lib/db";
import { UserUpdateSchema } from "@/lib/validators";

type Ctx = RouteContext<"/api/users/[id]">;

// PUT /api/users/:id: Admin edits details, role, active flag, and optionally sets a new password.
export const PUT = withErrors(async (request: Request, ctx: Ctx) => {
  const admin = await requireApiUser(["admin"]);
  const id = parseId((await ctx.params).id);
  const u = UserUpdateSchema.parse(await readJson(request));

  // Admins cannot lock themselves out.
  if (id === admin.id && (u.role !== "admin" || !u.is_active)) {
    apiError(409, "You cannot remove your own admin role or disable your own account.");
  }

  const sets = ["full_name = ?", "email = ?", "role = ?", "phone = ?", "is_active = ?"];
  const params: unknown[] = [u.full_name, u.email, u.role, u.phone || null, u.is_active ? 1 : 0];
  if (u.password) {
    sets.push("password_hash = ?");
    params.push(await bcrypt.hash(u.password, 10));
  }
  params.push(id);
  try {
    const result = await execute(`UPDATE users SET ${sets.join(", ")} WHERE id = ?`, params);
    if (result.affectedRows === 0) apiError(404, "User not found.");
    return json({ id });
  } catch (error) {
    rethrowDbConflict(error, { duplicate: ["email", "A user with this email already exists."] });
  }
});

// DELETE /api/users/:id: Admin only. Users with bookings or schedules are kept; disable them instead.
export const DELETE = withErrors(async (_req: Request, ctx: Ctx) => {
  const admin = await requireApiUser(["admin"]);
  const id = parseId((await ctx.params).id);
  if (id === admin.id) apiError(409, "You cannot delete your own account.");
  try {
    const result = await execute("DELETE FROM users WHERE id = ?", [id]);
    if (result.affectedRows === 0) apiError(404, "User not found.");
    return json({ ok: true });
  } catch (error) {
    rethrowDbConflict(error, {
      inUse: "This user has bookings, tickets, or schedules on record. Disable the account instead.",
    });
  }
});
