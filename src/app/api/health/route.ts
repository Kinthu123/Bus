import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

// Public health check: proves the app can reach the database (spec 0001, AC-1 and AC-3).
export async function GET() {
  try {
    const rows = await query<{ ok: number; version: string }>("SELECT 1 AS ok, VERSION() AS version");
    return Response.json({ status: "ok", database: "connected", version: rows[0]?.version });
  } catch (error) {
    console.error("Health check failed:", error);
    return Response.json({ status: "error", database: "unreachable" }, { status: 503 });
  }
}
