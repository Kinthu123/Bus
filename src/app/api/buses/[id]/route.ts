import { apiError, json, parseId, readJson, rethrowDbConflict, withErrors } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { execute, query } from "@/lib/db";
import { BusSchema } from "@/lib/validators";
import type { Bus } from "@/lib/types";

type Ctx = RouteContext<"/api/buses/[id]">;

// GET /api/buses/:id: Admin and Seller.
export const GET = withErrors(async (_req: Request, ctx: Ctx) => {
  await requireApiUser(["admin", "seller"]);
  const rows = await query<Bus>("SELECT * FROM buses WHERE id = ?", [parseId((await ctx.params).id)]);
  if (!rows[0]) apiError(404, "Bus not found.");
  return json({ bus: rows[0] });
});

// PUT /api/buses/:id: Admin only.
export const PUT = withErrors(async (request: Request, ctx: Ctx) => {
  await requireApiUser(["admin"]);
  const id = parseId((await ctx.params).id);
  const bus = BusSchema.parse(await readJson(request));

  // Do not shrink a bus below a seat number already sold on one of its trips.
  const [maxSeat] = await query<{ max_seat: number | null }>(
    "SELECT MAX(bk.seat_number) AS max_seat FROM bookings bk JOIN schedules s ON s.id = bk.schedule_id WHERE s.bus_id = ?",
    [id],
  );
  if (maxSeat?.max_seat && bus.seat_count < maxSeat.max_seat) {
    const text = `Seat ${maxSeat.max_seat} is already booked on this bus, so it needs at least ${maxSeat.max_seat} seats.`;
    apiError(409, text, { seat_count: text });
  }

  try {
    const result = await execute(
      "UPDATE buses SET plate_number = ?, bus_name = ?, bus_type = ?, seat_count = ? WHERE id = ?",
      [bus.plate_number, bus.bus_name, bus.bus_type, bus.seat_count, id],
    );
    if (result.affectedRows === 0) apiError(404, "Bus not found.");
    return json({ id });
  } catch (error) {
    rethrowDbConflict(error, { duplicate: ["plate_number", "Another bus already has this plate number."] });
  }
});

// DELETE /api/buses/:id: Admin only. Blocked by the database while schedules use the bus (spec 0002, AC-4).
export const DELETE = withErrors(async (_req: Request, ctx: Ctx) => {
  await requireApiUser(["admin"]);
  const id = parseId((await ctx.params).id);
  try {
    const result = await execute("DELETE FROM buses WHERE id = ?", [id]);
    if (result.affectedRows === 0) apiError(404, "Bus not found.");
    return json({ ok: true });
  } catch (error) {
    rethrowDbConflict(error, { inUse: "This bus has schedules. Delete or reassign its schedules first." });
  }
});
