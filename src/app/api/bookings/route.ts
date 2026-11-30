import { json, readJson, withErrors } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { createBooking, listBookings } from "@/lib/bookings";
import { BookingSchema } from "@/lib/validators";

// GET /api/bookings: Sellers get only their own bookings, Admins get all (optional ?from=&to=&seller=).
export const GET = withErrors(async (request: Request) => {
  const user = await requireApiUser(["admin", "seller"]);
  const params = new URL(request.url).searchParams;
  const sellerParam = Number(params.get("seller"));
  const bookings = await listBookings({
    sellerId: user.role === "seller" ? user.id : sellerParam > 0 ? sellerParam : undefined,
    from: params.get("from") || undefined,
    to: params.get("to") || undefined,
  });
  return json({ bookings });
});

// POST /api/bookings: Ticket Seller creates a booking for a walk in customer (scope 7).
export const POST = withErrors(async (request: Request) => {
  const user = await requireApiUser(["seller"]);
  const input = BookingSchema.parse(await readJson(request));
  const id = await createBooking(input, user.id);
  return json({ id }, 201);
});
