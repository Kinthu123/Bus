import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookingDetail } from "@/components/booking-detail";
import { PrintButton } from "@/components/print-button";
import { TicketCard } from "@/components/ticket-card";
import { Alert, PageHeader } from "@/components/ui/display";
import { getBooking, getTicketView } from "@/lib/bookings";

export const metadata: Metadata = { title: "Booking" };

// Admin view of any booking and its ticket (scope 15, connected workflow step 7).
export default async function AdminBookingPage({ params }: PageProps<"/admin/bookings/[id]">) {
  const id = Number((await params).id);
  const booking = Number.isInteger(id) && id > 0 ? await getBooking(id) : null;
  if (!booking) notFound();
  const ticket = booking.ticket_id ? await getTicketView(booking.id) : null;

  return (
    <>
      <div className="print:hidden">
        <PageHeader
          title="Booking"
          actions={
            <Link href="/admin/reports" className="text-sm font-medium text-brand-700 hover:underline">
              ← Back to reports
            </Link>
          }
        />
        <BookingDetail booking={booking} actions={ticket ? <PrintButton /> : undefined} />
        <h2 className="mt-8 mb-4 text-lg font-semibold text-slate-900">Ticket</h2>
      </div>
      {ticket ? (
        <TicketCard t={ticket} />
      ) : (
        <Alert tone="info">The seller has not issued a ticket for this booking yet.</Alert>
      )}
    </>
  );
}
