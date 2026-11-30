import type { Metadata } from "next";
import Link from "next/link";
import { BookingsTable } from "@/components/bookings-table";
import { CoinsIcon, TicketIcon } from "@/components/icons";
import { buttonClasses } from "@/components/ui/button";
import { Card, EmptyState, PageHeader, StatCard, Table } from "@/components/ui/display";
import { listBookings } from "@/lib/bookings";
import { listSellers } from "@/lib/catalog";
import { formatBaht, PAYMENT_LABEL } from "@/lib/format";
import { salesByPayment, salesBySeller } from "@/lib/reports";

export const metadata: Metadata = { title: "Reports" };

const inputClass =
  "block h-10 w-full rounded-[var(--radius-control)] border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-brand-600";
const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

// Admin booking and sales reports (scope 15): every booking, filter by booking date and seller.
export default async function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  const sp = await searchParams;
  const from = isDate(sp.from) ? sp.from : undefined;
  const to = isDate(sp.to) ? sp.to : undefined;
  const sellerId = Number(sp.seller) > 0 ? Number(sp.seller) : undefined;

  const [bookings, sellers, bySeller, byPayment] = await Promise.all([
    listBookings({ sellerId, from, to }),
    listSellers(),
    salesBySeller(from, to),
    salesByPayment(sellerId, from, to),
  ]);
  const total = bookings.reduce((sum, b) => sum + b.fare_paid, 0);
  const issued = bookings.filter((b) => b.ticket_id).length;
  const filtered = Boolean(from || to || sellerId);

  return (
    <>
      <PageHeader title="Booking & sales reports" description="Every booking made by every seller." />

      <Card className="mb-6">
        <form method="get" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
          <div className="space-y-1.5">
            <label htmlFor="from" className="block text-sm font-medium text-slate-800">
              Booked from
            </label>
            <input id="from" name="from" type="date" defaultValue={from} className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="to" className="block text-sm font-medium text-slate-800">
              Booked to
            </label>
            <input id="to" name="to" type="date" defaultValue={to} className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="seller" className="block text-sm font-medium text-slate-800">
              Seller
            </label>
            <select
              id="seller"
              name="seller"
              defaultValue={sellerId ? String(sellerId) : ""}
              className={inputClass}
            >
              <option value="">All sellers</option>
              {sellers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <button type="submit" className={buttonClasses("primary", "md")}>
              Apply
            </button>
            {filtered && (
              <Link href="/admin/reports" className={buttonClasses("ghost", "md")}>
                Reset
              </Link>
            )}
          </div>
        </form>
      </Card>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Revenue"
          value={formatBaht(total)}
          hint={filtered ? "For the filters above" : "All time"}
          icon={<CoinsIcon />}
        />
        <StatCard label="Bookings" value={bookings.length} icon={<TicketIcon />} />
        <StatCard label="Tickets issued" value={`${issued} / ${bookings.length}`} icon={<TicketIcon />} />
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Card title="Sales by seller" bodyClassName="p-0">
          <Table
            rows={bySeller}
            rowKey={(s) => s.seller_id}
            caption="Sales by seller"
            empty={<EmptyState message="No sales in this period." />}
            columns={[
              { header: "Seller", cell: (s) => s.seller_name },
              { header: "Bookings", cell: (s) => s.bookings, align: "right" },
              { header: "Revenue", cell: (s) => formatBaht(s.total), align: "right" },
            ]}
          />
        </Card>
        <Card title="Sales by payment method" bodyClassName="p-0">
          <Table
            rows={byPayment}
            rowKey={(p) => p.payment_method}
            caption="Sales by payment method"
            empty={<EmptyState message="No sales in this period." />}
            columns={[
              { header: "Method", cell: (p) => PAYMENT_LABEL[p.payment_method] },
              { header: "Bookings", cell: (p) => p.bookings, align: "right" },
              { header: "Revenue", cell: (p) => formatBaht(p.total), align: "right" },
            ]}
          />
        </Card>
      </div>

      <Card
        title="All bookings"
        description="Newest first. Open a booking to see its ticket."
        bodyClassName="p-0"
      >
        <BookingsTable rows={bookings} basePath="/admin/bookings" showSeller />
      </Card>
    </>
  );
}
