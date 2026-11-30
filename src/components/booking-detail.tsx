import { Badge, Card } from "@/components/ui/display";
import { formatBaht, formatDate, formatDateTime, formatTime, PAYMENT_LABEL } from "@/lib/format";
import type { BookingRow } from "@/lib/bookings";

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-slate-900">{children}</dd>
    </div>
  );
}

/** Read only booking summary shared by the Seller and Admin booking pages. */
export function BookingDetail({ booking, actions }: { booking: BookingRow; actions?: React.ReactNode }) {
  return (
    <Card
      title={<span className="font-mono">{booking.booking_code}</span>}
      description={
        booking.seller_id
          ? `Booked ${formatDateTime(booking.created_at)} at the counter by ${booking.seller_name}`
          : `Booked ${formatDateTime(booking.created_at)} online by ${booking.customer_account ?? "a customer"}`
      }
      actions={
        <>
          {booking.ticket_id ? (
            <Badge tone="success">Ticket issued</Badge>
          ) : (
            <Badge tone="warning">Ticket not issued</Badge>
          )}
          {actions}
        </>
      }
    >
      <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Item label="Route">
          {booking.origin} → {booking.destination}
        </Item>
        <Item label="Departure">
          {formatDate(booking.departure_at)}, {formatTime(booking.departure_at)}
        </Item>
        <Item label="Bus">
          {booking.bus_name} · <span className="font-mono">{booking.plate_number}</span>
        </Item>
        <Item label="Seat">{booking.seat_number}</Item>
        <Item label="Customer">{booking.customer_name}</Item>
        <Item label="Phone">{booking.customer_phone}</Item>
        <Item label="Email">{booking.customer_email ?? "-"}</Item>
        <Item label="Paid">
          {formatBaht(booking.fare_paid)} · {PAYMENT_LABEL[booking.payment_method]}
        </Item>
        {booking.ticket_number && (
          <Item label="Ticket number">
            <span className="font-mono">{booking.ticket_number}</span>
          </Item>
        )}
      </dl>
    </Card>
  );
}
