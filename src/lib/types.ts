// Row shapes for the six tables in database/bus_booking.sql (spec 0002).
// DATETIME columns arrive as "YYYY-MM-DD HH:MM:SS" strings in Bangkok time (dateStrings: true).

export type Role = "admin" | "seller" | "customer";
export type BusType = "Standard" | "VIP" | "Sleeper";
export type ScheduleStatus = "scheduled" | "cancelled";
export type PaymentMethod = "cash" | "card" | "qr" | "online";

export interface User {
  id: number;
  full_name: string;
  email: string;
  password_hash: string;
  role: Role;
  phone: string | null;
  is_active: 0 | 1;
  created_at: string;
  updated_at: string;
}

/** A user row safe to send to the browser. */
export type PublicUser = Omit<User, "password_hash">;

export interface Bus {
  id: number;
  plate_number: string;
  bus_name: string;
  bus_type: BusType;
  seat_count: number;
  created_at: string;
  updated_at: string;
}

export interface Route {
  id: number;
  origin: string;
  destination: string;
  distance_km: number | null;
  base_fare: number;
  created_at: string;
  updated_at: string;
}

export interface Schedule {
  id: number;
  bus_id: number;
  route_id: number;
  departure_at: string;
  arrival_at: string | null;
  fare: number;
  status: ScheduleStatus;
  created_by: number;
  created_at: string;
  updated_at: string;
}

export interface Booking {
  id: number;
  booking_code: string | null;
  schedule_id: number;
  seat_number: number;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  fare_paid: number;
  payment_method: PaymentMethod;
  seller_id: number | null; // null = online booking
  customer_id: number | null; // set for online bookings (spec 0005)
  created_at: string;
}

export interface Ticket {
  id: number;
  booking_id: number;
  ticket_number: string;
  issued_by: number;
  issued_at: string;
}
