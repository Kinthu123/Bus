import { json, readJson, rethrowDbConflict, withErrors } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { listBuses } from "@/lib/catalog";
import { execute } from "@/lib/db";
import { BusSchema } from "@/lib/validators";

const DUPLICATE: [string, string] = ["plate_number", "Another bus already has this plate number."];

// GET /api/buses: Admin and Seller (sellers can view buses).
export const GET = withErrors(async () => {
  await requireApiUser(["admin", "seller"]);
  return json({ buses: await listBuses() });
});

// POST /api/buses: Admin only (scope 9).
export const POST = withErrors(async (request: Request) => {
  await requireApiUser(["admin"]);
  const bus = BusSchema.parse(await readJson(request));
  try {
    const result = await execute(
      "INSERT INTO buses (plate_number, bus_name, bus_type, seat_count) VALUES (?, ?, ?, ?)",
      [bus.plate_number, bus.bus_name, bus.bus_type, bus.seat_count],
    );
    return json({ id: result.insertId }, 201);
  } catch (error) {
    rethrowDbConflict(error, { duplicate: DUPLICATE });
  }
});
