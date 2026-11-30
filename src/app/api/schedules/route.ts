import { json, readJson, withErrors } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { execute } from "@/lib/db";
import { assertBusFree, listSchedules } from "@/lib/schedules";
import { ScheduleSchema } from "@/lib/validators";

// GET /api/schedules?all=1: Admin and Seller (default: upcoming only).
export const GET = withErrors(async (request: Request) => {
  await requireApiUser(["admin", "seller"]);
  const all = new URL(request.url).searchParams.get("all") === "1";
  return json({ schedules: await listSchedules(!all) });
});

// POST /api/schedules: Admin only (scope 11).
export const POST = withErrors(async (request: Request) => {
  const user = await requireApiUser(["admin"]);
  const s = ScheduleSchema.parse(await readJson(request));
  await assertBusFree(s.bus_id, s.departure_at);
  const result = await execute(
    `INSERT INTO schedules (bus_id, route_id, departure_at, arrival_at, fare, status, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [s.bus_id, s.route_id, s.departure_at, s.arrival_at || null, s.fare, s.status, user.id],
  );
  return json({ id: result.insertId }, 201);
});
