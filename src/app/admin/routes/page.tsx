import type { Metadata } from "next";
import { listRoutes } from "@/lib/catalog";
import { RoutesManager } from "./routes-manager";

export const metadata: Metadata = { title: "Routes" };

// Route management (scope 10).
export default async function RoutesPage() {
  return <RoutesManager rows={await listRoutes()} />;
}
