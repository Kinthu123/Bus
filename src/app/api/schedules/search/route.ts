import { json, withErrors } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { searchSchedules } from "@/lib/schedules";

// GET /api/schedules/search?origin=&destination=&date=YYYY-MM-DD (scope 6). Admin and Seller.
export const GET = withErrors(async (request: Request) => {
  await requireApiUser(["admin", "seller", "customer"]);
  const params = new URL(request.url).searchParams;
  const date = params.get("date") ?? "";
  const schedules = await searchSchedules({
    origin: params.get("origin") || undefined,
    destination: params.get("destination") || undefined,
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined,
  });
  return json({ schedules });
});
