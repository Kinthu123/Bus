"use client";

import { CrudManager } from "@/components/crud-manager";
import { formatBaht } from "@/lib/format";
import type { RouteWithUsage } from "@/lib/catalog";

export function RoutesManager({ rows }: { rows: RouteWithUsage[] }) {
  return (
    <CrudManager<RouteWithUsage>
      title="Routes"
      description="Origin to destination with a base fare. New schedules copy the base fare."
      entity="route"
      endpoint="/api/routes"
      rows={rows}
      columns={[
        { header: "From", cell: (r) => <span className="font-medium">{r.origin}</span> },
        { header: "To", cell: (r) => <span className="font-medium">{r.destination}</span> },
        {
          header: "Distance",
          cell: (r) => (r.distance_km != null ? `${r.distance_km} km` : "-"),
          align: "right",
        },
        { header: "Base fare", cell: (r) => formatBaht(r.base_fare), align: "right" },
        { header: "Schedules", cell: (r) => r.schedule_count, align: "right" },
      ]}
      fields={[
        { name: "origin", label: "Origin", required: true, placeholder: "Bangkok" },
        { name: "destination", label: "Destination", required: true, placeholder: "Ayutthaya" },
        {
          name: "distance_km",
          label: "Distance (km)",
          type: "number",
          step: "0.1",
          min: 0,
          hint: "Optional",
        },
        { name: "base_fare", label: "Base fare (฿)", type: "number", step: "0.01", min: 0, required: true },
      ]}
      emptyValues={{ origin: "", destination: "", distance_km: "", base_fare: "" }}
      toValues={(r) => ({
        origin: r.origin,
        destination: r.destination,
        distance_km: r.distance_km != null ? String(r.distance_km) : "",
        base_fare: String(r.base_fare),
      })}
      deleteMessage={(r) =>
        r.schedule_count > 0
          ? `${r.origin} → ${r.destination} has ${r.schedule_count} schedule(s), so the database will refuse. Remove its schedules first.`
          : `This permanently removes ${r.origin} → ${r.destination}.`
      }
    />
  );
}
