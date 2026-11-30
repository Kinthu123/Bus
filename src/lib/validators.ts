import { z } from "zod";

// zod schemas for every API input (AGENTS.md: validate everything; repeat SQL CHECK rules here).

const trimmed = (label: string, max: number) =>
  z
    .string({ error: `${label} is required.` })
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} must be at most ${max} characters.`);

const money = z.coerce
  .number({ error: "Enter an amount." })
  .min(0, "Must be 0 or more.")
  .max(99999999, "Too large.");

/** "2026-12-01T08:00" (datetime-local) or "2026-12-01 08:00:00" → "2026-12-01 08:00:00" */
const localDateTime = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?$/, "Enter a valid date and time.")
  .transform((v) => {
    const [d, t] = v.replace("T", " ").split(" ");
    return `${d} ${t.length === 5 ? `${t}:00` : t}`;
  });

export const BookingSchema = z.object({
  schedule_id: z.coerce.number().int().positive("Pick a schedule."),
  seat_number: z.coerce.number({ error: "Pick a seat." }).int().min(1, "Pick a seat."),
  customer_name: trimmed("Customer name", 100),
  customer_phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{6,20}$/, "Enter a valid phone number (digits, 6 to 20)."),
  customer_email: z
    .union([z.literal(""), z.string().trim().email("Enter a valid email or leave it empty.").max(150)])
    .optional(),
  // Sellers pick how the customer paid; online bookings are always "online" (set by the server, spec 0005).
  payment_method: z.enum(["cash", "card", "qr"], { error: "Pick a payment method." }).optional(),
});

export const BusSchema = z.object({
  plate_number: trimmed("Plate number", 20),
  bus_name: trimmed("Bus name", 100),
  bus_type: z.enum(["Standard", "VIP", "Sleeper"], { error: "Pick a bus type." }),
  seat_count: z.coerce
    .number({ error: "Enter the number of seats." })
    .int("Whole numbers only.")
    .min(1, "At least 1 seat.")
    .max(60, "At most 60 seats."),
});

export const RouteSchema = z
  .object({
    origin: trimmed("Origin", 100),
    destination: trimmed("Destination", 100),
    distance_km: z
      .union([z.literal(""), z.null(), z.coerce.number().min(0, "Must be 0 or more.").max(99999)])
      .optional(),
    base_fare: money,
  })
  .refine((r) => r.origin.toLowerCase() !== r.destination.toLowerCase(), {
    path: ["destination"],
    message: "Destination must be different from origin.",
  });

export const ScheduleSchema = z
  .object({
    bus_id: z.coerce.number().int().positive("Pick a bus."),
    route_id: z.coerce.number().int().positive("Pick a route."),
    departure_at: localDateTime,
    arrival_at: z.union([z.literal(""), z.null(), localDateTime]).optional(),
    fare: money,
    status: z.enum(["scheduled", "cancelled"]).default("scheduled"),
  })
  .refine((s) => !s.arrival_at || s.arrival_at > s.departure_at, {
    path: ["arrival_at"],
    message: "Arrival must be after departure.",
  });

const password = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(72, "Password is too long.");

export const UserCreateSchema = z.object({
  full_name: trimmed("Full name", 100),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(150),
  role: z.enum(["admin", "seller", "customer"], { error: "Pick a role." }),
  phone: z
    .union([
      z.literal(""),
      z.null(),
      z
        .string()
        .trim()
        .regex(/^[0-9+\-\s]{6,20}$/, "Enter a valid phone number."),
    ])
    .optional(),
  is_active: z.coerce.boolean().default(true),
  password,
});

export const UserUpdateSchema = UserCreateSchema.extend({
  password: z.union([z.literal(""), password]).optional(),
});

/** Public customer sign up (spec 0005, AC-1). The role is never taken from input. */
export const RegisterSchema = z
  .object({
    full_name: trimmed("Full name", 100),
    email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(150),
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s]{6,20}$/, "Enter a valid phone number (digits, 6 to 20)."),
    password,
    confirm_password: z.string(),
  })
  .refine((v) => v.password === v.confirm_password, {
    path: ["confirm_password"],
    message: "Passwords do not match.",
  });
