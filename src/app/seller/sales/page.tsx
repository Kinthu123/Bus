import type { Metadata } from "next";
import { CoinsIcon, TicketIcon } from "@/components/icons";
import { Card, EmptyState, PageHeader, StatCard, Table } from "@/components/ui/display";
import { requirePageUser } from "@/lib/auth";
import { formatBaht, formatDate, PAYMENT_LABEL } from "@/lib/format";
import { dailySales, salesByPayment, salesSummary } from "@/lib/reports";

export const metadata: Metadata = { title: "My sales" };

// Seller's own sales records (scope 14).
export default async function SellerSalesPage() {
  const user = await requirePageUser(["seller"]);
  const [summary, daily, payments] = await Promise.all([
    salesSummary(user.id),
    dailySales(user.id),
    salesByPayment(user.id),
  ]);

  return (
    <>
      <PageHeader title="My sales" description="Only the bookings you sold are counted here." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Today"
          value={formatBaht(summary.today_total)}
          hint={`${summary.today_count} booking${summary.today_count === 1 ? "" : "s"}`}
          icon={<CoinsIcon />}
        />
        <StatCard
          label="This month"
          value={formatBaht(summary.month_total)}
          hint={`${summary.month_count} bookings`}
          icon={<CoinsIcon />}
        />
        <StatCard
          label="All time"
          value={formatBaht(summary.all_total)}
          hint={`${summary.all_count} bookings`}
          icon={<TicketIcon />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card title="Sales by day" description="Last 30 days" bodyClassName="p-0">
          <Table
            rows={daily}
            rowKey={(d) => d.day}
            caption="Sales by day"
            empty={<EmptyState message="No sales in the last 30 days." />}
            columns={[
              { header: "Day", cell: (d) => formatDate(d.day) },
              { header: "Bookings", cell: (d) => d.bookings, align: "right" },
              { header: "Total", cell: (d) => formatBaht(d.total), align: "right" },
            ]}
          />
        </Card>
        <Card title="By payment method" bodyClassName="p-0">
          <Table
            rows={payments}
            rowKey={(p) => p.payment_method}
            caption="Sales by payment method"
            empty={<EmptyState message="No sales yet." />}
            columns={[
              { header: "Method", cell: (p) => PAYMENT_LABEL[p.payment_method] },
              { header: "Bookings", cell: (p) => p.bookings, align: "right" },
              { header: "Total", cell: (p) => formatBaht(p.total), align: "right" },
            ]}
          />
        </Card>
      </div>
    </>
  );
}
