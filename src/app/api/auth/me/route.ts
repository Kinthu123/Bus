import { json, withErrors } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";

// GET /api/auth/me returns the logged in user (any role) or 401.
export const GET = withErrors(async () => {
  const user = await requireApiUser(["admin", "seller"]);
  return json({ user });
});
