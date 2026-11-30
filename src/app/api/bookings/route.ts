import { json, readJson, withErrors } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { createBooking, listBookings } from "@/lib/bookings";
import { BookingSchema } from "@/lib/validators";

// GET /api/bookings: Admins get all (optional ?from=&to=&seller=); Sellers get their counter sales;
// Customers get their own online bookings (spec 0005, AC-7).
export const GET = withErrors(async (request: Request) => {
  const user = await requireApiUser(["admin", "seller", "customer"]);
  const params = new URL(request.url).searchParams;
  const sellerParam = Number(params.get("seller"));
  const bookings = await listBookings({
    sellerId:
      user.role === "seller" ? user.id : user.role === "admin" && sellerParam > 0 ? sellerParam : undefined,
    customerId: user.role === "customer" ? user.id : undefined,
    from: params.get("from") || undefined,
    to: params.get("to") || undefined,
  });
  return json({ bookings });
});

// POST /api/bookings: a Ticket Seller books a walk in customer (scope 7), or a Customer books
// online and gets the ticket in the same step (spec 0005, AC-5). Admins do not sell.
export const POST = withErrors(async (request: Request) => {
  const user = await requireApiUser(["seller", "customer"]);
  const input = BookingSchema.parse(await readJson(request));
  const booker = {
    id: user.id,
    role: user.role === "customer" ? ("customer" as const) : ("seller" as const),
  };
  const { id, ticketId } = await createBooking(input, booker);
  return json({ id, ticket_id: ticketId }, 201);
});
