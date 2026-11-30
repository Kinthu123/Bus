import "server-only";
import { query } from "@/lib/db";
import type { Bus, PublicUser, Route } from "@/lib/types";

// Read helpers for buses, routes, and users (Admin management pages and dropdowns).

export interface BusWithUsage extends Bus {
  schedule_count: number;
}

export async function listBuses(): Promise<BusWithUsage[]> {
  const rows = await query<BusWithUsage>(
    `SELECT b.*, COUNT(s.id) AS schedule_count
       FROM buses b LEFT JOIN schedules s ON s.bus_id = b.id
      GROUP BY b.id, b.plate_number, b.bus_name, b.bus_type, b.seat_count, b.created_at, b.updated_at
      ORDER BY b.bus_name`,
  );
  return rows.map((r) => ({ ...r, schedule_count: Number(r.schedule_count) }));
}

export interface RouteWithUsage extends Route {
  schedule_count: number;
}

export async function listRoutes(): Promise<RouteWithUsage[]> {
  const rows = await query<RouteWithUsage>(
    `SELECT r.*, COUNT(s.id) AS schedule_count
       FROM routes r LEFT JOIN schedules s ON s.route_id = r.id
      GROUP BY r.id, r.origin, r.destination, r.distance_km, r.base_fare, r.created_at, r.updated_at
      ORDER BY r.origin, r.destination`,
  );
  return rows.map((r) => ({ ...r, schedule_count: Number(r.schedule_count) }));
}

export interface UserWithUsage extends PublicUser {
  booking_count: number;
}

export async function listUsers(): Promise<UserWithUsage[]> {
  const rows = await query<UserWithUsage>(
    `SELECT u.id, u.full_name, u.email, u.role, u.phone, u.is_active, u.created_at, u.updated_at, COUNT(bk.id) AS booking_count
       FROM users u LEFT JOIN bookings bk ON bk.seller_id = u.id OR bk.customer_id = u.id
      GROUP BY u.id, u.full_name, u.email, u.role, u.phone, u.is_active, u.created_at, u.updated_at
      ORDER BY u.role, u.full_name`,
  );
  return rows.map((r) => ({ ...r, booking_count: Number(r.booking_count) }));
}

export async function listSellers(): Promise<{ id: number; full_name: string }[]> {
  return query("SELECT id, full_name FROM users WHERE role = 'seller' ORDER BY full_name");
}
