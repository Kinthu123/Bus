"use client";

import { CrudManager, type FieldDef } from "@/components/crud-manager";
import { Badge } from "@/components/ui/display";
import { formatDateTime } from "@/lib/format";
import type { UserWithUsage } from "@/lib/catalog";

const base: FieldDef[] = [
  { name: "full_name", label: "Full name", required: true },
  { name: "email", label: "Email", type: "email", required: true },
  { name: "phone", label: "Phone", type: "text", hint: "Optional (customers use it to prefill bookings)" },
  {
    name: "role",
    label: "Role",
    type: "select",
    required: true,
    options: [
      { value: "seller", label: "Ticket Seller" },
      { value: "customer", label: "Customer" },
      { value: "admin", label: "Admin" },
    ],
  },
  { name: "is_active", label: "Account active (can log in)", type: "checkbox" },
];

export function UsersManager({ rows, currentUserId }: { rows: UserWithUsage[]; currentUserId: number }) {
  return (
    <CrudManager<UserWithUsage>
      title="Users"
      description="Staff and customer accounts. Assign roles and disable accounts that should no longer log in."
      entity="user"
      endpoint="/api/users"
      rows={rows}
      columns={[
        {
          header: "Name",
          cell: (u) => (
            <span className="font-medium">
              {u.full_name}
              {u.id === currentUserId && <span className="ml-2 text-xs text-slate-500">(you)</span>}
            </span>
          ),
        },
        { header: "Email", cell: (u) => u.email },
        { header: "Phone", cell: (u) => u.phone ?? "-" },
        {
          header: "Role",
          cell: (u) =>
            u.role === "admin" ? (
              <Badge tone="brand">Admin</Badge>
            ) : u.role === "seller" ? (
              <Badge>Ticket Seller</Badge>
            ) : (
              <Badge tone="success">Customer</Badge>
            ),
        },
        {
          header: "Status",
          cell: (u) =>
            u.is_active ? <Badge tone="success">Active</Badge> : <Badge tone="danger">Disabled</Badge>,
        },
        { header: "Bookings", cell: (u) => u.booking_count, align: "right" },
        { header: "Created", cell: (u) => formatDateTime(u.created_at) },
      ]}
      fields={[
        ...base,
        {
          name: "password",
          label: "Password",
          type: "password",
          required: true,
          hint: "At least 8 characters",
        },
      ]}
      editFields={[
        ...base,
        {
          name: "password",
          label: "New password",
          type: "password",
          hint: "Leave empty to keep the current password",
        },
      ]}
      emptyValues={{ full_name: "", email: "", phone: "", role: "seller", is_active: "true", password: "" }}
      toValues={(u) => ({
        full_name: u.full_name,
        email: u.email,
        phone: u.phone ?? "",
        role: u.role,
        is_active: u.is_active ? "true" : "false",
        password: "",
      })}
      canDelete={(u) => u.id !== currentUserId && u.booking_count === 0}
      extraActions={[
        {
          label: "Disable",
          show: (u) => Boolean(u.is_active) && u.id !== currentUserId,
          confirm: {
            title: "Disable this account?",
            message: (u) =>
              `${u.full_name} will be logged out on their next action and cannot log in again until re enabled.`,
            confirmLabel: "Disable",
          },
          request: (u) => ({
            url: `/api/users/${u.id}`,
            method: "PUT",
            body: {
              full_name: u.full_name,
              email: u.email,
              phone: u.phone ?? "",
              role: u.role,
              is_active: false,
              password: "",
            },
          }),
        },
      ]}
    />
  );
}
