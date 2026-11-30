import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getCurrentUser } from "@/lib/auth";
import { dashboardFor } from "@/lib/session";

// Every /customer page: database checked login + Customer role (spec 0005, AC-3).
// Staff are sent to their own dashboard; they never use the customer area.
export default async function CustomerLayout({ children }: LayoutProps<"/customer">) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/customer");
  if (user.role !== "customer") redirect(dashboardFor(user.role));
  return <AppShell user={user}>{children}</AppShell>;
}
