import type { Metadata } from "next";
import { requirePageUser } from "@/lib/auth";
import { listUsers } from "@/lib/catalog";
import { UsersManager } from "./users-manager";

export const metadata: Metadata = { title: "Users" };

// User management (scope 12). Admin only (the layout also enforces it).
export default async function UsersPage() {
  const me = await requirePageUser(["admin"]);
  return <UsersManager rows={await listUsers()} currentUserId={me.id} />;
}
