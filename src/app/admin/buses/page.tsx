import type { Metadata } from "next";
import { listBuses } from "@/lib/catalog";
import { BusesManager } from "./buses-manager";

export const metadata: Metadata = { title: "Buses" };

// Bus management (scope 9). The admin layout already enforces the Admin role.
export default async function BusesPage() {
  return <BusesManager rows={await listBuses()} />;
}
