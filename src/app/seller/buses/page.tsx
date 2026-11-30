import type { Metadata } from "next";
import { Badge, Card, PageHeader, Table } from "@/components/ui/display";
import { listBuses } from "@/lib/catalog";

export const metadata: Metadata = { title: "Buses" };

// Sellers can view buses but not change them (scope 9; the API rejects seller writes with 403).
export default async function SellerBusesPage() {
  const buses = await listBuses();
  return (
    <>
      <PageHeader title="Buses" description="The fleet, view only. Ask an admin to add or change a bus." />
      <Card bodyClassName="p-0">
        <Table
          rows={buses}
          rowKey={(b) => b.id}
          caption="Buses"
          columns={[
            { header: "Bus name", cell: (b) => <span className="font-medium">{b.bus_name}</span> },
            { header: "Plate", cell: (b) => <span className="font-mono">{b.plate_number}</span> },
            { header: "Type", cell: (b) => <Badge>{b.bus_type}</Badge> },
            { header: "Seats", cell: (b) => b.seat_count, align: "right" },
          ]}
        />
      </Card>
    </>
  );
}
