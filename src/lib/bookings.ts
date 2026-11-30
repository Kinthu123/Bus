import "server-only";
import type { PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { pool, query } from "@/lib/db";
import { apiError, mysqlErrorCode } from "@/lib/api";
import type { TicketView } from "@/components/ticket-card";
import type { PaymentMethod, PublicUser } from "@/lib/types";

export interface BookingRow {
  id: number;
  booking_code: string;
  schedule_id: number;
  seat_number: number;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  fare_paid: number;
  payment_method: PaymentMethod;
  seller_id: number | null; // null = online booking (spec 0005)
  seller_name: string; // "Online" for online bookings
  customer_id: number | null;
  customer_account: string | null; // the Customer account that booked online
  created_at: string;
  departure_at: string;
  origin: string;
  destination: string;
  bus_name: string;
  plate_number: string;
  ticket_id: number | null;
  ticket_number: string | null;
  issued_at: string | null;
}

const BOOKING_SELECT = `
  SELECT bk.id, bk.booking_code, bk.schedule_id, bk.seat_number, bk.customer_name, bk.customer_phone,
         bk.customer_email, bk.fare_paid, bk.payment_method, bk.seller_id, COALESCE(u.full_name, 'Online') AS seller_name,
         bk.customer_id, cu.full_name AS customer_account,
         bk.created_at, s.departure_at, r.origin, r.destination, b.bus_name, b.plate_number,
         t.id AS ticket_id, t.ticket_number, t.issued_at
    FROM bookings bk
    LEFT JOIN users u ON u.id = bk.seller_id
    LEFT JOIN users cu ON cu.id = bk.customer_id
    JOIN schedules s ON s.id = bk.schedule_id
    JOIN routes r ON r.id = s.route_id
    JOIN buses b ON b.id = s.bus_id
    LEFT JOIN tickets t ON t.booking_id = bk.id`;

export interface BookingFilters {
  sellerId?: number;
  customerId?: number; // a customer's own online bookings (spec 0005)
  from?: string; // YYYY-MM-DD, by booking date
  to?: string;
}

/** Bookings, newest first. Sellers pass their own id so they never see other sellers' bookings (scope 14). */
export async function listBookings({ sellerId, customerId, from, to }: BookingFilters = {}): Promise<
  BookingRow[]
> {
  const where: string[] = [];
  const params: unknown[] = [];
  if (customerId) {
    where.push("bk.customer_id = ?");
    params.push(customerId);
  }
  if (sellerId) {
    where.push("bk.seller_id = ?");
    params.push(sellerId);
  }
  if (from) {
    where.push("bk.created_at >= ?");
    params.push(`${from} 00:00:00`);
  }
  if (to) {
    where.push("bk.created_at <= ?");
    params.push(`${to} 23:59:59`);
  }
  const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  return query<BookingRow>(`${BOOKING_SELECT} ${clause} ORDER BY bk.created_at DESC, bk.id DESC`, params);
}

export async function getBooking(id: number): Promise<BookingRow | null> {
  const rows = await query<BookingRow>(`${BOOKING_SELECT} WHERE bk.id = ?`, [id]);
  return rows[0] ?? null;
}

/** True when this user may open this booking: admins any, sellers their counter sales, customers their online bookings. */
export function canOpenBooking(user: Pick<PublicUser, "id" | "role">, booking: BookingRow): boolean {
  if (user.role === "admin") return true;
  if (user.role === "seller") return booking.seller_id === user.id;
  return booking.customer_id === user.id;
}

/** Load a booking the user may open; anything else looks like 404 so other people's bookings stay hidden. */
export async function getBookingFor(user: PublicUser, id: number): Promise<BookingRow> {
  const booking = await getBooking(id);
  if (!booking || !canOpenBooking(user, booking)) apiError(404, "Booking not found.");
  return booking;
}

export interface NewBooking {
  schedule_id: number;
  seat_number: number;
  customer_name: string;
  customer_phone: string;
  customer_email?: string | null;
  payment_method?: PaymentMethod;
}

/** Who is booking: a Ticket Seller at the counter, or a Customer online (spec 0005). */
export interface Booker {
  id: number;
  role: "seller" | "customer";
}

async function withTransaction<T>(fn: (conn: PoolConnection) => Promise<T>): Promise<T> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

/**
 * Create a booking inside one transaction (scope 7, spec 0002 invariants):
 * schedule must exist, be scheduled and in the future; seat must be within the bus seat count;
 * fare_paid is copied from the schedule; the unique key stops a double booking (409).
 * Online (customer) bookings also issue their ticket in the same transaction (spec 0005, AC-5).
 */
export async function createBooking(
  input: NewBooking,
  booker: Booker,
): Promise<{ id: number; ticketId: number | null }> {
  const online = booker.role === "customer";
  try {
    return await withTransaction(async (conn) => {
      const [rows] = await conn.query<RowDataPacket[]>(
        `SELECT s.id, s.fare, s.status, s.departure_at > NOW() AS upcoming, b.seat_count
           FROM schedules s JOIN buses b ON b.id = s.bus_id
          WHERE s.id = ? FOR UPDATE`,
        [input.schedule_id],
      );
      const schedule = rows[0] as
        { fare: number; status: string; upcoming: number; seat_count: number } | undefined;
      if (!schedule) apiError(404, "Schedule not found.");
      if (schedule.status !== "scheduled")
        apiError(409, "This trip was cancelled and can no longer be booked.");
      if (!Number(schedule.upcoming)) apiError(409, "This trip has already departed.");
      if (input.seat_number < 1 || input.seat_number > schedule.seat_count) {
        apiError(400, `Seat must be between 1 and ${schedule.seat_count}.`, {
          seat_number: "Pick a seat on this bus.",
        });
      }

      const [result] = await conn.execute<ResultSetHeader>(
        `INSERT INTO bookings (schedule_id, seat_number, customer_name, customer_phone, customer_email, fare_paid, payment_method, seller_id, customer_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          input.schedule_id,
          input.seat_number,
          input.customer_name,
          input.customer_phone,
          input.customer_email || null,
          schedule.fare,
          online ? "online" : (input.payment_method ?? "cash"),
          online ? null : booker.id,
          online ? booker.id : null,
        ],
      );
      const id = result.insertId;
      // booking_code = BK-<departure YYYYMMDD>-<id padded to 5> (spec 0002 value sourcing)
      await conn.execute(
        `UPDATE bookings bk JOIN schedules s ON s.id = bk.schedule_id
            SET bk.booking_code = CONCAT('BK-', DATE_FORMAT(s.departure_at, '%Y%m%d'), '-', LPAD(bk.id, 5, '0'))
          WHERE bk.id = ?`,
        [id],
      );
      let ticketId: number | null = null;
      if (online) {
        const [ticket] = await conn.execute<ResultSetHeader>(
          `INSERT INTO tickets (booking_id, ticket_number, issued_by)
           VALUES (?, CONCAT('TKT-', DATE_FORMAT(CURDATE(), '%Y%m%d'), '-', LPAD(?, 5, '0')), ?)`,
          [id, id, booker.id],
        );
        ticketId = ticket.insertId;
      }
      return { id, ticketId };
    });
  } catch (error) {
    if (mysqlErrorCode(error) === "ER_DUP_ENTRY") {
      apiError(409, "That seat was just taken. Please pick another seat.", {
        seat_number: "Seat already taken.",
      });
    }
    throw error;
  }
}

/** Issue the ticket for a booking once (scope 8). Returns the existing ticket id if already issued. */
export async function issueTicket(
  bookingId: number,
  issuedBy: number,
): Promise<{ id: number; created: boolean }> {
  const existing = await query<{ id: number }>("SELECT id FROM tickets WHERE booking_id = ?", [bookingId]);
  if (existing[0]) return { id: existing[0].id, created: false };
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO tickets (booking_id, ticket_number, issued_by)
       VALUES (?, CONCAT('TKT-', DATE_FORMAT(CURDATE(), '%Y%m%d'), '-', LPAD(?, 5, '0')), ?)`,
      [bookingId, bookingId, issuedBy],
    );
    return { id: result.insertId, created: true };
  } catch (error) {
    // Two clicks at once: the unique key on booking_id keeps it to one ticket.
    if (mysqlErrorCode(error) === "ER_DUP_ENTRY") {
      const again = await query<{ id: number }>("SELECT id FROM tickets WHERE booking_id = ?", [bookingId]);
      if (again[0]) return { id: again[0].id, created: false };
    }
    throw error;
  }
}

/** Everything the boarding pass needs. */
export async function getTicketView(bookingId: number): Promise<TicketView | null> {
  const rows = await query<TicketView>(
    `SELECT t.ticket_number, t.issued_at, iu.full_name AS issued_by_name,
            bk.booking_code, bk.customer_name, bk.customer_phone, bk.seat_number, bk.fare_paid, bk.payment_method,
            r.origin, r.destination, s.departure_at, s.arrival_at, b.bus_name, b.bus_type, b.plate_number
       FROM tickets t
       JOIN users iu ON iu.id = t.issued_by
       JOIN bookings bk ON bk.id = t.booking_id
       JOIN schedules s ON s.id = bk.schedule_id
       JOIN routes r ON r.id = s.route_id
       JOIN buses b ON b.id = s.bus_id
      WHERE t.booking_id = ?`,
    [bookingId],
  );
  return rows[0] ?? null;
}
