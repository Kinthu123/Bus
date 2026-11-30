import "server-only";
import { apiError } from "@/lib/api";
import { query } from "@/lib/db";
import type { BusType, ScheduleStatus } from "@/lib/types";

/** A schedule joined with its bus, route, and live seat counts. */
export interface ScheduleRow {
  id: number;
  departure_at: string;
  arrival_at: string | null;
  fare: number;
  status: ScheduleStatus;
  bus_id: number;
  bus_name: string;
  bus_type: BusType;
  plate_number: string;
  seat_count: number;
  route_id: number;
  origin: string;
  destination: string;
  booked: number;
  seats_left: number;
}

const BASE_SELECT = `
  SELECT s.id, s.departure_at, s.arrival_at, s.fare, s.status,
         b.id AS bus_id, b.bus_name, b.bus_type, b.plate_number, b.seat_count,
         r.id AS route_id, r.origin, r.destination,
         COUNT(bk.id) AS booked,
         b.seat_count - COUNT(bk.id) AS seats_left
    FROM schedules s
    JOIN buses b ON b.id = s.bus_id
    JOIN routes r ON r.id = s.route_id
    LEFT JOIN bookings bk ON bk.schedule_id = s.id`;

const GROUP = `GROUP BY s.id, s.departure_at, s.arrival_at, s.fare, s.status, b.id, b.bus_name, b.bus_type,
                         b.plate_number, b.seat_count, r.id, r.origin, r.destination`;

/** Numbers from COUNT() can arrive as strings on some drivers; normalise them. */
function normalise(rows: ScheduleRow[]): ScheduleRow[] {
  return rows.map((r) => ({ ...r, booked: Number(r.booked), seats_left: Number(r.seats_left) }));
}

export interface SearchInput {
  origin?: string;
  destination?: string;
  date?: string; // YYYY-MM-DD
}

/**
 * Seller search (scope 6): upcoming, not cancelled trips, optionally filtered by origin, destination, and date.
 * "Upcoming" uses the database clock in Bangkok time.
 */
export async function searchSchedules({ origin, destination, date }: SearchInput): Promise<ScheduleRow[]> {
  const where = ["s.status = 'scheduled'", "s.departure_at > NOW()"];
  const params: unknown[] = [];
  if (origin) {
    where.push("r.origin = ?");
    params.push(origin);
  }
  if (destination) {
    where.push("r.destination = ?");
    params.push(destination);
  }
  if (date) {
    where.push("DATE(s.departure_at) = ?");
    params.push(date);
  }
  const rows = await query<ScheduleRow>(
    `${BASE_SELECT} WHERE ${where.join(" AND ")} ${GROUP} ORDER BY s.departure_at`,
    params,
  );
  return normalise(rows);
}

/** Admin list: every schedule, newest departures last; `upcomingOnly` hides past trips. */
export async function listSchedules(upcomingOnly: boolean): Promise<ScheduleRow[]> {
  const where = upcomingOnly ? "WHERE s.departure_at > NOW()" : "";
  const rows = await query<ScheduleRow>(`${BASE_SELECT} ${where} ${GROUP} ORDER BY s.departure_at`, []);
  return normalise(rows);
}

export async function getSchedule(id: number): Promise<ScheduleRow | null> {
  const rows = await query<ScheduleRow>(`${BASE_SELECT} WHERE s.id = ? ${GROUP}`, [id]);
  return normalise(rows)[0] ?? null;
}

export async function takenSeats(scheduleId: number): Promise<number[]> {
  const rows = await query<{ seat_number: number }>(
    "SELECT seat_number FROM bookings WHERE schedule_id = ? ORDER BY seat_number",
    [scheduleId],
  );
  return rows.map((r) => r.seat_number);
}

/** Distinct cities for the search dropdowns. */
export async function routeCities(): Promise<{ origins: string[]; destinations: string[] }> {
  const [origins, destinations] = await Promise.all([
    query<{ city: string }>("SELECT DISTINCT origin AS city FROM routes ORDER BY origin"),
    query<{ city: string }>("SELECT DISTINCT destination AS city FROM routes ORDER BY destination"),
  ]);
  return { origins: origins.map((o) => o.city), destinations: destinations.map((d) => d.city) };
}

/** The same bus cannot leave twice within 1 hour; catches obvious double scheduling. */
export async function assertBusFree(busId: number, departureAt: string, excludeId?: number) {
  const rows = await query<{ id: number }>(
    `SELECT id FROM schedules
      WHERE bus_id = ? AND status = 'scheduled' AND id <> ?
        AND ABS(TIMESTAMPDIFF(MINUTE, departure_at, ?)) < 60
      LIMIT 1`,
    [busId, excludeId ?? 0, departureAt],
  );
  if (rows[0]) {
    const text = "This bus already has a trip within an hour of that time.";
    apiError(409, text, { departure_at: text });
  }
}
