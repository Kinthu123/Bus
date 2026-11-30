import "server-only";
import { query } from "@/lib/db";
import type { PaymentMethod } from "@/lib/types";

// Sales and dashboard figures. "Today" and "this month" use the database clock in Bangkok time (spec 0002, AC-8).

export interface SalesSummary {
  today_count: number;
  today_total: number;
  month_count: number;
  month_total: number;
  all_count: number;
  all_total: number;
}

function sellerClause(sellerId?: number) {
  return sellerId
    ? { where: "WHERE seller_id = ?", params: [sellerId] }
    : { where: "", params: [] as unknown[] };
}

export async function salesSummary(sellerId?: number): Promise<SalesSummary> {
  const { where, params } = sellerClause(sellerId);
  const rows = await query<Record<keyof SalesSummary, number | string | null>>(
    `SELECT
        SUM(CASE WHEN DATE(created_at) = CURDATE() THEN 1 ELSE 0 END) AS today_count,
        COALESCE(SUM(CASE WHEN DATE(created_at) = CURDATE() THEN fare_paid END), 0) AS today_total,
        SUM(CASE WHEN created_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01') THEN 1 ELSE 0 END) AS month_count,
        COALESCE(SUM(CASE WHEN created_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01') THEN fare_paid END), 0) AS month_total,
        COUNT(*) AS all_count,
        COALESCE(SUM(fare_paid), 0) AS all_total
       FROM bookings ${where}`,
    params,
  );
  const r = rows[0];
  return {
    today_count: Number(r?.today_count ?? 0),
    today_total: Number(r?.today_total ?? 0),
    month_count: Number(r?.month_count ?? 0),
    month_total: Number(r?.month_total ?? 0),
    all_count: Number(r?.all_count ?? 0),
    all_total: Number(r?.all_total ?? 0),
  };
}

export interface DailySales {
  day: string;
  bookings: number;
  total: number;
}

/** Sales per booking day, most recent first (last 30 days). */
export async function dailySales(sellerId?: number): Promise<DailySales[]> {
  const params: unknown[] = [];
  let where = "WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)";
  if (sellerId) {
    where += " AND seller_id = ?";
    params.push(sellerId);
  }
  const rows = await query<{ day: string; bookings: number; total: number }>(
    `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS day, COUNT(*) AS bookings, SUM(fare_paid) AS total
       FROM bookings ${where}
      GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')
      ORDER BY day DESC`,
    params,
  );
  return rows.map((r) => ({ day: r.day, bookings: Number(r.bookings), total: Number(r.total) }));
}

export interface PaymentSplit {
  payment_method: PaymentMethod;
  bookings: number;
  total: number;
}

export async function salesByPayment(sellerId?: number, from?: string, to?: string): Promise<PaymentSplit[]> {
  const where: string[] = [];
  const params: unknown[] = [];
  if (sellerId) {
    where.push("seller_id = ?");
    params.push(sellerId);
  }
  if (from) {
    where.push("created_at >= ?");
    params.push(`${from} 00:00:00`);
  }
  if (to) {
    where.push("created_at <= ?");
    params.push(`${to} 23:59:59`);
  }
  const rows = await query<PaymentSplit>(
    `SELECT payment_method, COUNT(*) AS bookings, SUM(fare_paid) AS total
       FROM bookings ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
      GROUP BY payment_method ORDER BY total DESC`,
    params,
  );
  return rows.map((r) => ({ ...r, bookings: Number(r.bookings), total: Number(r.total) }));
}

export interface SellerSales {
  seller_id: number; // 0 = online sales (spec 0005)
  seller_name: string;
  bookings: number;
  total: number;
}

/** Admin report: sales per seller in a date range. */
export async function salesBySeller(from?: string, to?: string): Promise<SellerSales[]> {
  const where: string[] = [];
  const params: unknown[] = [];
  if (from) {
    where.push("bk.created_at >= ?");
    params.push(`${from} 00:00:00`);
  }
  if (to) {
    where.push("bk.created_at <= ?");
    params.push(`${to} 23:59:59`);
  }
  const rows = await query<SellerSales>(
    `SELECT COALESCE(u.id, 0) AS seller_id, COALESCE(u.full_name, 'Online') AS seller_name, COUNT(bk.id) AS bookings,
            COALESCE(SUM(bk.fare_paid), 0) AS total
       FROM bookings bk LEFT JOIN users u ON u.id = bk.seller_id
       ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
      GROUP BY COALESCE(u.id, 0), COALESCE(u.full_name, 'Online') ORDER BY total DESC`,
    params,
  );
  return rows.map((r) => ({ ...r, bookings: Number(r.bookings), total: Number(r.total) }));
}

export interface SystemCounts {
  buses: number;
  routes: number;
  upcoming_schedules: number;
  users: number;
  sellers: number;
  customers: number;
  online_bookings: number;
  tickets_unissued: number;
}

export async function systemCounts(): Promise<SystemCounts> {
  const rows = await query<Record<keyof SystemCounts, number>>(
    `SELECT
       (SELECT COUNT(*) FROM buses) AS buses,
       (SELECT COUNT(*) FROM routes) AS routes,
       (SELECT COUNT(*) FROM schedules WHERE status = 'scheduled' AND departure_at > NOW()) AS upcoming_schedules,
       (SELECT COUNT(*) FROM users) AS users,
       (SELECT COUNT(*) FROM users WHERE role = 'seller' AND is_active = 1) AS sellers,
       (SELECT COUNT(*) FROM users WHERE role = 'customer') AS customers,
       (SELECT COUNT(*) FROM bookings WHERE seller_id IS NULL) AS online_bookings,
       (SELECT COUNT(*) FROM bookings bk LEFT JOIN tickets t ON t.booking_id = bk.id WHERE t.id IS NULL) AS tickets_unissued`,
  );
  const r = rows[0];
  return {
    buses: Number(r.buses),
    routes: Number(r.routes),
    upcoming_schedules: Number(r.upcoming_schedules),
    users: Number(r.users),
    sellers: Number(r.sellers),
    customers: Number(r.customers),
    online_bookings: Number(r.online_bookings),
    tickets_unissued: Number(r.tickets_unissued),
  };
}
