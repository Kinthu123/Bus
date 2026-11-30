import type { Metadata } from "next";
import Link from "next/link";
import { BookingsTable } from "@/components/bookings-table";
import { BusIcon, CalendarIcon, CoinsIcon, RouteIcon, TicketIcon, UsersIcon } from "@/components/icons";
import { Card, PageHeader, StatCard } from "@/components/ui/display";
import { requirePageUser } from "@/lib/auth";
import { listBookings } from "@/lib/bookings";
import { formatBaht } from "@/lib/format";
import { salesSummary, systemCounts } from "@/lib/reports";

export const metadata: Metadata = { title: "Admin dashboard" };

// Admin dashboard (scope 13): live system totals and the latest bookings.
export default async function AdminDashboard() {
  const user = await requirePageUser(["admin"]);
  const [counts, sales, recent] = await Promise.all([systemCounts(), salesSummary(), listBookings()]);

  return (
    <>
      <PageHeader title={`Welcome, ${user.full_name}`} description="Today across the whole system." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Revenue today"
          value={formatBaht(sales.today_total)}
          hint={`${sales.today_count} bookings today`}
          icon={<CoinsIcon />}
        />
        <StatCard
          label="Revenue this month"
          value={formatBaht(sales.month_total)}
          hint={`${sales.month_count} bookings`}
          icon={<CoinsIcon />}
        />
        <StatCard
          label="Online bookings"
          value={counts.online_bookings}
          hint="Booked by customers"
          icon={<TicketIcon />}
        />
        <StatCard
          label="Tickets waiting"
          value={counts.tickets_unissued}
          hint="Bookings without an issued ticket"
          icon={<TicketIcon />}
        />
        <StatCard label="Upcoming trips" value={counts.upcoming_schedules} icon={<CalendarIcon />} />
        <StatCard label="Buses / routes" value={`${counts.buses} / ${counts.routes}`} icon={<BusIcon />} />
        <StatCard
          label="Users"
          value={counts.users}
          hint={`${counts.sellers} active sellers · ${counts.customers} customers`}
          icon={<UsersIcon />}
        />
      </div>

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { href: "/admin/users", label: "Manage users", icon: UsersIcon },
          { href: "/admin/buses", label: "Manage buses", icon: BusIcon },
          { href: "/admin/routes", label: "Manage routes", icon: RouteIcon },
          { href: "/admin/schedules", label: "Manage schedules", icon: CalendarIcon },
        ].map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="hover:border-brand-200 hover:bg-brand-50 flex items-center gap-3 rounded-[var(--radius-card)] border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-800 shadow-sm"
          >
            <Icon className="text-brand-600" /> {label}
          </Link>
        ))}
      </div>

      <Card
        title="Latest bookings"
        actions={
          <Link href="/admin/reports" className="text-brand-700 text-sm font-medium hover:underline">
            View all reports →
          </Link>
        }
        bodyClassName="p-0"
      >
        <BookingsTable rows={recent.slice(0, 8)} basePath="/admin/bookings" showSeller />
      </Card>
    </>
  );
}
