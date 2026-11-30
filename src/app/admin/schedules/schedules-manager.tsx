"use client";

import Link from "next/link";
import { CrudManager } from "@/components/crud-manager";
import { buttonClasses } from "@/components/ui/button";
import { Badge } from "@/components/ui/display";
import { formatBaht, formatDateTime } from "@/lib/format";
import type { ScheduleRow } from "@/lib/schedules";

interface Props {
  rows: ScheduleRow[];
  showAll: boolean;
  buses: { id: number; label: string }[];
  routes: { id: number; label: string; fare: number }[];
}

/** "2026-12-01 08:00:00" → "2026-12-01T08:00" for <input type="datetime-local">. */
const toLocalInput = (v: string | null) => (v ? v.slice(0, 16).replace(" ", "T") : "");

export function SchedulesManager({ rows, showAll, buses, routes }: Props) {
  const fareByRoute = new Map(routes.map((r) => [String(r.id), String(r.fare)]));
  return (
    <CrudManager<ScheduleRow>
      title="Schedules"
      description="Trips sellers can book. Cancelled trips disappear from seller search."
      entity="schedule"
      endpoint="/api/schedules"
      rows={rows}
      toolbar={
        <Link
          href={showAll ? "/admin/schedules" : "/admin/schedules?all=1"}
          className={buttonClasses("secondary", "md")}
        >
          {showAll ? "Upcoming only" : "Show past trips"}
        </Link>
      }
      columns={[
        {
          header: "Departure",
          cell: (s) => <span className="font-medium">{formatDateTime(s.departure_at)}</span>,
        },
        { header: "Route", cell: (s) => `${s.origin} → ${s.destination}` },
        { header: "Bus", cell: (s) => s.bus_name },
        { header: "Fare", cell: (s) => formatBaht(s.fare), align: "right" },
        { header: "Booked", cell: (s) => `${s.booked} / ${s.seat_count}`, align: "right" },
        {
          header: "Status",
          cell: (s) =>
            s.status === "cancelled" ? (
              <Badge tone="danger">Cancelled</Badge>
            ) : (
              <Badge tone="success">Scheduled</Badge>
            ),
        },
      ]}
      fields={[
        {
          name: "route_id",
          label: "Route",
          type: "select",
          required: true,
          options: routes.map((r) => ({ value: String(r.id), label: r.label })),
          hint: "Picking a route fills in its base fare.",
        },
        {
          name: "bus_id",
          label: "Bus",
          type: "select",
          required: true,
          options: buses.map((b) => ({ value: String(b.id), label: b.label })),
        },
        { name: "departure_at", label: "Departure", type: "datetime-local", required: true },
        { name: "arrival_at", label: "Arrival", type: "datetime-local", hint: "Optional" },
        { name: "fare", label: "Fare (฿)", type: "number", step: "0.01", min: 0, required: true },
        {
          name: "status",
          label: "Status",
          type: "select",
          required: true,
          options: [
            { value: "scheduled", label: "Scheduled" },
            { value: "cancelled", label: "Cancelled" },
          ],
        },
      ]}
      emptyValues={{
        route_id: "",
        bus_id: "",
        departure_at: "",
        arrival_at: "",
        fare: "",
        status: "scheduled",
      }}
      toValues={(s) => ({
        route_id: String(s.route_id),
        bus_id: String(s.bus_id),
        departure_at: toLocalInput(s.departure_at),
        arrival_at: toLocalInput(s.arrival_at),
        fare: String(s.fare),
        status: s.status,
      })}
      onFieldChange={(name, value, values) =>
        name === "route_id" && fareByRoute.has(value)
          ? { ...values, fare: fareByRoute.get(value) ?? values.fare }
          : values
      }
      canDelete={(s) => s.booked === 0}
      extraActions={[
        {
          label: "Cancel trip",
          show: (s) => s.status === "scheduled",
          confirm: {
            title: "Cancel this trip?",
            message: (s) =>
              `${s.origin} → ${s.destination} on ${formatDateTime(s.departure_at)} will no longer appear in seller search.` +
              (s.booked > 0 ? ` ${s.booked} existing booking(s) stay on record.` : ""),
            confirmLabel: "Cancel trip",
          },
          request: (s) => ({ url: `/api/schedules/${s.id}`, method: "PATCH", body: { status: "cancelled" } }),
        },
      ]}
    />
  );
}
