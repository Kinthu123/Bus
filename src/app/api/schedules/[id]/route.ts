import { z } from "zod";
import { apiError, json, parseId, readJson, rethrowDbConflict, withErrors } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { execute, query } from "@/lib/db";
import { assertBusFree, getSchedule } from "@/lib/schedules";
import { ScheduleSchema } from "@/lib/validators";

type Ctx = RouteContext<"/api/schedules/[id]">;

export const GET = withErrors(async (_req: Request, ctx: Ctx) => {
  await requireApiUser(["admin", "seller"]);
  const schedule = await getSchedule(parseId((await ctx.params).id));
  if (!schedule) apiError(404, "Schedule not found.");
  return json({ schedule });
});

// PUT /api/schedules/:id: Admin edits a trip.
export const PUT = withErrors(async (request: Request, ctx: Ctx) => {
  await requireApiUser(["admin"]);
  const id = parseId((await ctx.params).id);
  const s = ScheduleSchema.parse(await readJson(request));
  const current = await getSchedule(id);
  if (!current) apiError(404, "Schedule not found.");

  if (current.booked > 0 && s.bus_id !== current.bus_id) {
    // A new bus must still have every booked seat number.
    const [bus] = await query<{ seat_count: number }>("SELECT seat_count FROM buses WHERE id = ?", [
      s.bus_id,
    ]);
    const [max] = await query<{ m: number }>(
      "SELECT MAX(seat_number) AS m FROM bookings WHERE schedule_id = ?",
      [id],
    );
    if (!bus || bus.seat_count < Number(max?.m ?? 0)) {
      const text = `Seat ${max?.m} is booked on this trip; pick a bus with at least that many seats.`;
      apiError(409, text, { bus_id: text });
    }
  }
  if (s.status === "scheduled") await assertBusFree(s.bus_id, s.departure_at, id);

  await execute(
    "UPDATE schedules SET bus_id = ?, route_id = ?, departure_at = ?, arrival_at = ?, fare = ?, status = ? WHERE id = ?",
    [s.bus_id, s.route_id, s.departure_at, s.arrival_at || null, s.fare, s.status, id],
  );
  return json({ id });
});

// PATCH /api/schedules/:id { status: "cancelled" }: Admin cancels a trip (one way).
export const PATCH = withErrors(async (request: Request, ctx: Ctx) => {
  await requireApiUser(["admin"]);
  const id = parseId((await ctx.params).id);
  z.object({ status: z.literal("cancelled") }).parse(await readJson(request));
  const result = await execute("UPDATE schedules SET status = 'cancelled' WHERE id = ?", [id]);
  if (result.affectedRows === 0) apiError(404, "Schedule not found.");
  return json({ id, status: "cancelled" });
});

// DELETE /api/schedules/:id: Admin only. Blocked once any booking exists (cancel instead).
export const DELETE = withErrors(async (_req: Request, ctx: Ctx) => {
  await requireApiUser(["admin"]);
  const id = parseId((await ctx.params).id);
  try {
    const result = await execute("DELETE FROM schedules WHERE id = ?", [id]);
    if (result.affectedRows === 0) apiError(404, "Schedule not found.");
    return json({ ok: true });
  } catch (error) {
    rethrowDbConflict(error, {
      inUse: "This trip already has bookings, so it cannot be deleted. Cancel it instead.",
    });
  }
});
