import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PrintButton } from "@/components/print-button";
import { TicketCard } from "@/components/ticket-card";
import { requirePageUser } from "@/lib/auth";
import { getBooking, getTicketView } from "@/lib/bookings";

export const metadata: Metadata = { title: "Ticket" };

// The issued ticket, ready to print (scope 8).
export default async function SellerTicketPage({ params }: PageProps<"/seller/bookings/[id]/ticket">) {
  const user = await requirePageUser(["seller"]);
  const id = Number((await params).id);
  const booking = Number.isInteger(id) && id > 0 ? await getBooking(id) : null;
  if (!booking || booking.seller_id !== user.id) notFound();
  const ticket = await getTicketView(booking.id);
  if (!ticket) redirect(`/seller/bookings/${booking.id}`);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={`/seller/bookings/${booking.id}`}
          className="text-brand-700 text-sm font-medium hover:underline"
        >
          ← Back to booking
        </Link>
        <div className="flex gap-2">
          <Link
            href="/seller/search"
            className="inline-flex h-10 items-center rounded-[var(--radius-control)] px-4 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            New booking
          </Link>
          <PrintButton />
        </div>
      </div>
      <TicketCard t={ticket} />
    </>
  );
}
