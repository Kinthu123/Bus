import { apiError, json, parseId, withErrors } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { getBookingFor, getTicketView, issueTicket } from "@/lib/bookings";

// GET /api/bookings/:id/ticket: the issued ticket (Admin any, Seller own counter sale, Customer own online booking).
export const GET = withErrors(async (_request: Request, ctx: RouteContext<"/api/bookings/[id]/ticket">) => {
  const user = await requireApiUser(["admin", "seller", "customer"]);
  const booking = await getBookingFor(user, parseId((await ctx.params).id));
  const ticket = await getTicketView(booking.id);
  if (!ticket) apiError(404, "No ticket has been issued for this booking yet.");
  return json({ ticket });
});

// POST /api/bookings/:id/ticket: Seller issues the ticket for their own booking, once (scope 8).
export const POST = withErrors(async (_request: Request, ctx: RouteContext<"/api/bookings/[id]/ticket">) => {
  const user = await requireApiUser(["seller"]);
  const booking = await getBookingFor(user, parseId((await ctx.params).id));
  const { id, created } = await issueTicket(booking.id, user.id);
  return json({ id, created }, created ? 201 : 200);
});
