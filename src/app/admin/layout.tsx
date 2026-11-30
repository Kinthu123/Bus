import { AppShell } from "@/components/app-shell";
import { requirePageUser } from "@/lib/auth";

// Every /admin page: database checked login + Admin role (spec 0004, AC-5, AC-7).
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await requirePageUser(["admin"], "/admin");
  return <AppShell user={user}>{children}</AppShell>;
}
