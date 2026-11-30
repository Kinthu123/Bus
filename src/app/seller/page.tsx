import type { Metadata } from "next";
import Link from "next/link";
import { BookingsTable } from "@/components/bookings-table";
import { CalendarIcon, CoinsIcon, SearchIcon, TicketIcon } from "@/components/icons";
import { LinkButton } from "@/components/ui/button";
import { Card, PageHeader, StatCard } from "@/components/ui/display";
import { requirePageUser } from "@/lib/auth";
import { listBookings } from "@/lib/bookings";
import { formatBaht } from "@/lib/format";
import { salesSummary } from "@/lib/reports";
import { searchSchedules } from "@/lib/schedules";

export const metadata: Metadata = { title: "Seller dashboard" };

// Ticket Seller dashboard (scope 13): today's own sales, trips available, and recent bookings.
export default async function SellerDashboard() {
  const user = await requirePageUser(["seller"]);
  const [sales, mine, upcoming] = await Promise.all([
    salesSummary(user.id),
    listBookings({ sellerId: user.id }),
    searchSchedules({}),
  ]);
  const unissued = mine.filter((b) => !b.ticket_id).length;

  return (
    <>
      <PageHeader
        title={`Hello, ${user.full_name}`}
        description="Your counter at a glance."
        actions={
          <LinkButton href="/seller/search">
            <SearchIcon width={16} height={16} /> Search trips
          </LinkButton>
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="My sales today"
          value={formatBaht(sales.today_total)}
          hint={`${sales.today_count} bookings`}
          icon={<CoinsIcon />}
        />
        <StatCard
          label="My bookings"
          value={sales.all_count}
          hint={`${formatBaht(sales.all_total)} all time`}
          icon={<TicketIcon />}
        />
        <StatCard
          label="Tickets to issue"
          value={unissued}
          hint="Your bookings without a ticket"
          icon={<TicketIcon />}
        />
        <StatCard
          label="Trips open for sale"
          value={upcoming.filter((s) => s.seats_left > 0).length}
          icon={<CalendarIcon />}
        />
      </div>
      <Card
        title="My recent bookings"
        actions={
          <Link href="/seller/bookings" className="text-brand-700 text-sm font-medium hover:underline">
            View all →
          </Link>
        }
        bodyClassName="p-0"
      >
        <BookingsTable rows={mine.slice(0, 8)} basePath="/seller/bookings" />
      </Card>
    </>
  );
}
