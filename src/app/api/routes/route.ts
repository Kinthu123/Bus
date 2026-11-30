import { json, readJson, rethrowDbConflict, withErrors } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { listRoutes } from "@/lib/catalog";
import { execute } from "@/lib/db";
import { RouteSchema } from "@/lib/validators";

// GET /api/routes: Admin and Seller.
export const GET = withErrors(async () => {
  await requireApiUser(["admin", "seller"]);
  return json({ routes: await listRoutes() });
});

// POST /api/routes: Admin only (scope 10).
export const POST = withErrors(async (request: Request) => {
  await requireApiUser(["admin"]);
  const r = RouteSchema.parse(await readJson(request));
  try {
    const result = await execute(
      "INSERT INTO routes (origin, destination, distance_km, base_fare) VALUES (?, ?, ?, ?)",
      [
        r.origin,
        r.destination,
        r.distance_km === "" || r.distance_km == null ? null : r.distance_km,
        r.base_fare,
      ],
    );
    return json({ id: result.insertId }, 201);
  } catch (error) {
    rethrowDbConflict(error, { duplicate: ["destination", "This route already exists."] });
  }
});
