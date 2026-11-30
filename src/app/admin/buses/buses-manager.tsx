"use client";

import { CrudManager } from "@/components/crud-manager";
import { Badge } from "@/components/ui/display";
import type { BusWithUsage } from "@/lib/catalog";

const TYPE_TONE = { Standard: "neutral", VIP: "brand", Sleeper: "success" } as const;

export function BusesManager({ rows }: { rows: BusWithUsage[] }) {
  return (
    <CrudManager<BusWithUsage>
      title="Buses"
      description="The fleet. Seats are numbered 1 to the seat count."
      entity="bus"
      endpoint="/api/buses"
      rows={rows}
      columns={[
        { header: "Bus name", cell: (b) => <span className="font-medium">{b.bus_name}</span> },
        { header: "Plate", cell: (b) => <span className="font-mono">{b.plate_number}</span> },
        { header: "Type", cell: (b) => <Badge tone={TYPE_TONE[b.bus_type]}>{b.bus_type}</Badge> },
        { header: "Seats", cell: (b) => b.seat_count, align: "right" },
        { header: "Schedules", cell: (b) => b.schedule_count, align: "right" },
      ]}
      fields={[
        { name: "bus_name", label: "Bus name", required: true, placeholder: "Express 05" },
        { name: "plate_number", label: "Plate number", required: true, placeholder: "10-3456 BKK" },
        {
          name: "bus_type",
          label: "Bus type",
          type: "select",
          required: true,
          options: [
            { value: "Standard", label: "Standard" },
            { value: "VIP", label: "VIP" },
            { value: "Sleeper", label: "Sleeper" },
          ],
        },
        {
          name: "seat_count",
          label: "Seat count",
          type: "number",
          required: true,
          min: 1,
          max: 60,
          hint: "1 to 60",
        },
      ]}
      emptyValues={{ bus_name: "", plate_number: "", bus_type: "Standard", seat_count: "40" }}
      toValues={(b) => ({
        bus_name: b.bus_name,
        plate_number: b.plate_number,
        bus_type: b.bus_type,
        seat_count: String(b.seat_count),
      })}
      deleteMessage={(b) =>
        b.schedule_count > 0
          ? `${b.bus_name} has ${b.schedule_count} schedule(s), so the database will refuse. Remove its schedules first.`
          : `This permanently removes ${b.bus_name}.`
      }
    />
  );
}
