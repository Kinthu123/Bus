import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert, Badge, Card, PageHeader } from "@/components/ui/display";
import { getSchedule, takenSeats } from "@/lib/schedules";
import { formatBaht, formatDate, formatTime } from "@/lib/format";
import { BookingForm } from "@/components/booking-form";

/** Schedule details + seat pick + passenger form, shared by Sellers (scope 7) and Customers (spec 0005, AC-5). */
export async function BookTrip({
  scheduleId,
  mode,
  backHref,
  defaults,
}: {
  scheduleId: string;
  mode: "seller" | "customer";
  backHref: string;
  defaults?: { name?: string; phone?: string | null; email?: string };
}) {
  const id = Number(scheduleId);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [schedule, taken] = await Promise.all([getSchedule(id), takenSeats(id)]);
  if (!schedule) notFound();

  const bookable = schedule.status === "scheduled" && schedule.seats_left > 0;

  return (
    <>
      <PageHeader
        title="Book a seat"
        description={
          mode === "customer"
            ? "Pick a free seat, check the passenger details, and confirm."
            : "Pick a free seat, enter the customer's details, and confirm."
        }
        actions={
          <Link href={backHref} className="text-brand-700 text-sm font-medium hover:underline">
            ← Back to search
          </Link>
        }
      />

      <Card className="mb-6">
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">Route</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">
              {schedule.origin} → {schedule.destination}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">Departure</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">
              {formatDate(schedule.departure_at)}, {formatTime(schedule.departure_at)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">Bus</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">
              {schedule.bus_name} <Badge>{schedule.bus_type}</Badge>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">Fare</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">{formatBaht(schedule.fare)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">Seats left</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">
              {schedule.seats_left} of {schedule.seat_count}
            </dd>
          </div>
        </dl>
      </Card>

      {schedule.status === "cancelled" ? (
        <Alert tone="error" title="This trip was cancelled">
          It can no longer be booked. Go back and pick another trip.
        </Alert>
      ) : !bookable ? (
        <Alert tone="error" title="This trip is full">
          Every seat is taken. Go back and pick another trip.
        </Alert>
      ) : (
        <BookingForm
          mode={mode}
          defaults={defaults}
          scheduleId={schedule.id}
          seatCount={schedule.seat_count}
          taken={taken}
          fare={schedule.fare}
        />
      )}
    </>
  );
}
