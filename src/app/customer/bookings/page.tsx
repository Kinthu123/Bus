import type { Metadata } from "next";
import { BookingsTable } from "@/components/bookings-table";
import { SearchIcon } from "@/components/icons";
import { LinkButton } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/display";
import { requirePageUser } from "@/lib/auth";
import { listBookings } from "@/lib/bookings";

export const metadata: Metadata = { title: "My trips" };

// A customer's own online bookings only (spec 0005, AC-7).
export default async function CustomerBookingsPage() {
  const user = await requirePageUser(["customer"]);
  const bookings = await listBookings({ customerId: user.id });
  return (
    <>
      <PageHeader
        title="My trips"
        description="Every trip you booked online. Open one to see or print your ticket."
        actions={
          <LinkButton href="/customer/search">
            <SearchIcon width={16} height={16} /> Book a trip
          </LinkButton>
        }
      />
      <Card bodyClassName="p-0">
        <BookingsTable rows={bookings} basePath="/customer/bookings" />
      </Card>
    </>
  );
}
