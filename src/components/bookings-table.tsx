import Link from "next/link";
import { Badge, EmptyState, Table, type Column } from "@/components/ui/display";
import { formatBaht, formatDateTime, PAYMENT_LABEL } from "@/lib/format";
import type { BookingRow } from "@/lib/bookings";

/** Bookings list shared by Seller records and Admin reports. `basePath` decides where a row links. */
export function BookingsTable({
  rows,
  basePath,
  showSeller = false,
}: {
  rows: BookingRow[];
  basePath: "/seller/bookings" | "/admin/bookings" | "/customer/bookings";
  showSeller?: boolean;
}) {
  const columns: Column<BookingRow>[] = [
    {
      header: "Booking",
      cell: (b) => (
        <Link href={`${basePath}/${b.id}`} className="text-brand-700 font-mono font-medium hover:underline">
          {b.booking_code}
        </Link>
      ),
    },
    { header: "Booked at", cell: (b) => formatDateTime(b.created_at) },
    { header: "Customer", cell: (b) => b.customer_name },
    { header: "Trip", cell: (b) => `${b.origin} → ${b.destination}` },
    { header: "Departure", cell: (b) => formatDateTime(b.departure_at) },
    { header: "Seat", cell: (b) => b.seat_number, align: "center" },
    ...(showSeller ? [{ header: "Seller", cell: (b: BookingRow) => b.seller_name }] : []),
    { header: "Paid", cell: (b) => PAYMENT_LABEL[b.payment_method] },
    { header: "Fare", cell: (b) => formatBaht(b.fare_paid), align: "right" },
    {
      header: "Ticket",
      cell: (b) =>
        b.ticket_id ? <Badge tone="success">Issued</Badge> : <Badge tone="warning">Not issued</Badge>,
    },
  ];
  return (
    <Table
      columns={columns}
      rows={rows}
      rowKey={(b) => b.id}
      caption="Bookings"
      empty={<EmptyState message="No bookings found." />}
    />
  );
}
