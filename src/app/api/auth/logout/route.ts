import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/lib/session";

// POST /api/auth/logout clears the session cookie, even if the token already expired (spec 0004, AC-3).
export async function POST() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  return Response.json({ ok: true });
}
