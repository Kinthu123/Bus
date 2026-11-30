import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/print-button";
import { TicketCard } from "@/components/ticket-card";
import { Alert } from "@/components/ui/display";
import { requirePageUser } from "@/lib/auth";
import { canOpenBooking, getBooking, getTicketView } from "@/lib/bookings";

export const metadata: Metadata = { title: "My ticket" };

// The customer's ticket for one of their own online bookings (spec 0005, AC-5, AC-7).
export default async function CustomerTicketPage({
  params,
  searchParams,
}: PageProps<"/customer/bookings/[id]">) {
  const user = await requirePageUser(["customer"]);
  const id = Number((await params).id);
  const booking = Number.isInteger(id) && id > 0 ? await getBooking(id) : null;
  if (!booking || !canOpenBooking(user, booking)) notFound();
  const ticket = await getTicketView(booking.id);
  const { created } = await searchParams;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/customer/bookings" className="text-brand-700 text-sm font-medium hover:underline">
          ← My trips
        </Link>
        <div className="flex gap-2">
          <Link
            href="/customer/search"
            className="inline-flex h-10 items-center rounded-[var(--radius-control)] px-4 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Book another trip
          </Link>
          {ticket && <PrintButton />}
        </div>
      </div>
      {created && (
        <div className="mb-6 print:hidden">
          <Alert tone="success" title="You're booked!">
            Seat {booking.seat_number} is yours. Show this ticket when you board.
          </Alert>
        </div>
      )}
      {ticket ? <TicketCard t={ticket} /> : <Alert tone="info">Your ticket is being prepared.</Alert>}
    </>
  );
}
