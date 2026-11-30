import type { Metadata } from "next";
import { BookingsTable } from "@/components/bookings-table";
import { PlusIcon } from "@/components/icons";
import { LinkButton } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/display";
import { requirePageUser } from "@/lib/auth";
import { listBookings } from "@/lib/bookings";

export const metadata: Metadata = { title: "My bookings" };

// Seller booking records: only their own (scope 14).
export default async function SellerBookingsPage() {
  const user = await requirePageUser(["seller"]);
  const bookings = await listBookings({ sellerId: user.id });
  return (
    <>
      <PageHeader
        title="My bookings"
        description="Every booking you have made, newest first."
        actions={
          <LinkButton href="/seller/search">
            <PlusIcon width={16} height={16} /> New booking
          </LinkButton>
        }
      />
      <Card bodyClassName="p-0">
        <BookingsTable rows={bookings} basePath="/seller/bookings" />
      </Card>
    </>
  );
}
