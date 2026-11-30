import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon, CalendarIcon, SearchIcon, TicketIcon } from "@/components/icons";
import { LinkButton } from "@/components/ui/button";
import { Card, EmptyState, PageHeader, StatCard } from "@/components/ui/display";
import { requirePageUser } from "@/lib/auth";
import { listBookings } from "@/lib/bookings";
import { query } from "@/lib/db";
import { formatBaht, formatDate, formatTime } from "@/lib/format";

export const metadata: Metadata = { title: "My dashboard" };

// Customer dashboard (spec 0005, AC-7): upcoming trips first.
export default async function CustomerDashboard() {
  const user = await requirePageUser(["customer"]);
  const [mine, [{ now }]] = await Promise.all([
    listBookings({ customerId: user.id }),
    query<{ now: string }>("SELECT DATE_FORMAT(NOW(), '%Y-%m-%d %H:%i:%s') AS now"),
  ]);
  const upcoming = mine
    .filter((b) => b.departure_at > now)
    .sort((a, b) => a.departure_at.localeCompare(b.departure_at));
  const spent = mine.reduce((sum, b) => sum + b.fare_paid, 0);

  return (
    <>
      <PageHeader
        title={`Hi, ${user.full_name}`}
        description="Your trips at a glance."
        actions={
          <LinkButton href="/customer/search">
            <SearchIcon width={16} height={16} /> Book a trip
          </LinkButton>
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Upcoming trips" value={upcoming.length} icon={<CalendarIcon />} />
        <StatCard label="Trips booked" value={mine.length} icon={<TicketIcon />} />
        <StatCard label="Total spent" value={formatBaht(spent)} icon={<TicketIcon />} />
      </div>

      <Card title="Upcoming trips" bodyClassName="p-0">
        {upcoming.length === 0 ? (
          <EmptyState
            message="You have no upcoming trips."
            action={<LinkButton href="/customer/search">Find a trip</LinkButton>}
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {upcoming.map((b) => (
              <li key={b.id}>
                <Link
                  href={`/customer/bookings/${b.id}`}
                  className="flex flex-wrap items-center gap-4 px-5 py-4 hover:bg-slate-50"
                >
                  <div className="min-w-40">
                    <p className="text-sm text-slate-500">{formatDate(b.departure_at)}</p>
                    <p className="text-lg font-semibold text-slate-900">{formatTime(b.departure_at)}</p>
                  </div>
                  <div className="min-w-48 flex-1">
                    <p className="flex items-center gap-2 font-medium text-slate-900">
                      {b.origin} <ArrowRightIcon width={16} height={16} className="text-slate-400" />{" "}
                      {b.destination}
                    </p>
                    <p className="text-sm text-slate-500">
                      {b.bus_name} · Seat {b.seat_number} ·{" "}
                      <span className="font-mono">{b.booking_code}</span>
                    </p>
                  </div>
                  <span className="text-brand-700 text-sm font-medium">View ticket →</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
