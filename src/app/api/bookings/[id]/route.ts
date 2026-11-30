import { json, parseId, withErrors } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { getBookingFor } from "@/lib/bookings";

// GET /api/bookings/:id: Admin any, Seller only their own (others look like 404).
export const GET = withErrors(async (_request: Request, ctx: RouteContext<"/api/bookings/[id]">) => {
  const user = await requireApiUser(["admin", "seller", "customer"]);
  const booking = await getBookingFor(user, parseId((await ctx.params).id));
  return json({ booking });
});
