import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookingDetail } from "@/components/booking-detail";
import { LinkButton } from "@/components/ui/button";
import { Alert, PageHeader } from "@/components/ui/display";
import { requirePageUser } from "@/lib/auth";
import { getBooking } from "@/lib/bookings";
import { IssueTicketButton } from "./issue-ticket-button";

export const metadata: Metadata = { title: "Booking" };

// Booking detail with "Issue ticket" (scope 7 and 8). Sellers only see their own bookings.
export default async function SellerBookingPage({
  params,
  searchParams,
}: PageProps<"/seller/bookings/[id]">) {
  const user = await requirePageUser(["seller"]);
  const id = Number((await params).id);
  const booking = Number.isInteger(id) && id > 0 ? await getBooking(id) : null;
  if (!booking || booking.seller_id !== user.id) notFound();
  const { created } = await searchParams;

  return (
    <>
      <PageHeader
        title="Booking"
        actions={
          <Link href="/seller/bookings" className="text-brand-700 text-sm font-medium hover:underline">
            ← All my bookings
          </Link>
        }
      />
      {created && (
        <div className="mb-6">
          <Alert tone="success" title="Booking confirmed">
            Seat {booking.seat_number} is saved for {booking.customer_name}. Issue the ticket to finish.
          </Alert>
        </div>
      )}
      <BookingDetail
        booking={booking}
        actions={
          booking.ticket_id ? (
            <LinkButton href={`/seller/bookings/${booking.id}/ticket`} size="sm">
              View ticket
            </LinkButton>
          ) : (
            <IssueTicketButton bookingId={booking.id} />
          )
        }
      />
    </>
  );
}
