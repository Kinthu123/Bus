import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getCurrentUser } from "@/lib/auth";

// Every /seller page: database checked login + Seller role (spec 0004, AC-5, AC-7).
export default async function SellerLayout({ children }: LayoutProps<"/seller">) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/seller");
  if (user.role === "admin") redirect("/admin"); // Admins do not sell.
  return <AppShell user={user}>{children}</AppShell>;
}
