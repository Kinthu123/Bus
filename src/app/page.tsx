import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { dashboardFor } from "@/lib/session";

// "/" sends people to their dashboard or to login (the proxy usually handles this first).
export default async function Home() {
  const user = await getCurrentUser();
  redirect(user ? dashboardFor(user.role) : "/login");
}
