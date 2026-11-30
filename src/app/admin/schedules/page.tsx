import type { Metadata } from "next";
import { listBuses, listRoutes } from "@/lib/catalog";
import { listSchedules } from "@/lib/schedules";
import { SchedulesManager } from "./schedules-manager";

export const metadata: Metadata = { title: "Schedules" };

// Schedule management (scope 11). ?all=1 also shows past trips.
export default async function SchedulesPage({ searchParams }: PageProps<"/admin/schedules">) {
  const all = (await searchParams).all === "1";
  const [schedules, buses, routes] = await Promise.all([listSchedules(!all), listBuses(), listRoutes()]);
  return (
    <SchedulesManager
      rows={schedules}
      showAll={all}
      buses={buses.map((b) => ({ id: b.id, label: `${b.bus_name} (${b.bus_type}, ${b.seat_count} seats)` }))}
      routes={routes.map((r) => ({ id: r.id, label: `${r.origin} → ${r.destination}`, fare: r.base_fare }))}
    />
  );
}
