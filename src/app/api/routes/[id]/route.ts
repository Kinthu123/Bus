import { apiError, json, parseId, readJson, rethrowDbConflict, withErrors } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { execute, query } from "@/lib/db";
import { RouteSchema } from "@/lib/validators";
import type { Route } from "@/lib/types";

type Ctx = RouteContext<"/api/routes/[id]">;

export const GET = withErrors(async (_req: Request, ctx: Ctx) => {
  await requireApiUser(["admin", "seller"]);
  const rows = await query<Route>("SELECT * FROM routes WHERE id = ?", [parseId((await ctx.params).id)]);
  if (!rows[0]) apiError(404, "Route not found.");
  return json({ route: rows[0] });
});

// PUT /api/routes/:id: Admin only. Existing schedules keep their own fare.
export const PUT = withErrors(async (request: Request, ctx: Ctx) => {
  await requireApiUser(["admin"]);
  const id = parseId((await ctx.params).id);
  const r = RouteSchema.parse(await readJson(request));
  try {
    const result = await execute(
      "UPDATE routes SET origin = ?, destination = ?, distance_km = ?, base_fare = ? WHERE id = ?",
      [
        r.origin,
        r.destination,
        r.distance_km === "" || r.distance_km == null ? null : r.distance_km,
        r.base_fare,
        id,
      ],
    );
    if (result.affectedRows === 0) apiError(404, "Route not found.");
    return json({ id });
  } catch (error) {
    rethrowDbConflict(error, { duplicate: ["destination", "This route already exists."] });
  }
});

// DELETE /api/routes/:id: Admin only. Blocked while schedules use the route.
export const DELETE = withErrors(async (_req: Request, ctx: Ctx) => {
  await requireApiUser(["admin"]);
  const id = parseId((await ctx.params).id);
  try {
    const result = await execute("DELETE FROM routes WHERE id = ?", [id]);
    if (result.affectedRows === 0) apiError(404, "Route not found.");
    return json({ ok: true });
  } catch (error) {
    rethrowDbConflict(error, { inUse: "This route has schedules. Delete its schedules first." });
  }
});
