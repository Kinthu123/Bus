"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ComponentType, type ReactNode, type SVGProps } from "react";
import {
  BusIcon,
  CalendarIcon,
  CloseIcon,
  CoinsIcon,
  DashboardIcon,
  LogoutIcon,
  MenuIcon,
  ReportIcon,
  RouteIcon,
  SearchIcon,
  TicketIcon,
  UsersIcon,
} from "@/components/icons";
import type { Role } from "@/lib/types";

interface NavItem {
  href: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}

// Role menus (spec 0003): each role sees only its own items.
const MENUS: Record<Role, NavItem[]> = {
  admin: [
    { href: "/admin", label: "Dashboard", icon: DashboardIcon },
    { href: "/admin/users", label: "Users", icon: UsersIcon },
    { href: "/admin/buses", label: "Buses", icon: BusIcon },
    { href: "/admin/routes", label: "Routes", icon: RouteIcon },
    { href: "/admin/schedules", label: "Schedules", icon: CalendarIcon },
    { href: "/admin/reports", label: "Reports", icon: ReportIcon },
  ],
  seller: [
    { href: "/seller", label: "Dashboard", icon: DashboardIcon },
    { href: "/seller/search", label: "Search trips", icon: SearchIcon },
    { href: "/seller/bookings", label: "Bookings", icon: TicketIcon },
    { href: "/seller/sales", label: "Sales", icon: CoinsIcon },
    { href: "/seller/buses", label: "Buses", icon: BusIcon },
  ],
  customer: [
    { href: "/customer", label: "Dashboard", icon: DashboardIcon },
    { href: "/customer/search", label: "Search trips", icon: SearchIcon },
    { href: "/customer/bookings", label: "My trips", icon: TicketIcon },
  ],
};

const ROLE_LABEL: Record<Role, string> = { admin: "Admin", seller: "Ticket Seller", customer: "Customer" };

// Pages that are not menu items but belong to one (so the sidebar still shows where you are).
const SECTION_ALIASES: Record<string, string> = {
  "/seller/book": "/seller/search", // picking a seat is part of searching trips
  "/admin/bookings": "/admin/reports", // booking details are opened from reports
  "/customer/book": "/customer/search", // customers pick a seat from search too
};

function isActive(pathname: string, href: string) {
  const alias = Object.entries(SECTION_ALIASES).find(
    ([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  const path = alias ? alias[1] : pathname;
  // Dashboards match exactly; other items also match their sub pages.
  return href === "/admin" || href === "/seller" || href === "/customer"
    ? path === href
    : path === href || path.startsWith(`${href}/`);
}

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="rounded-lg bg-white/10 p-1.5 text-white">
        <BusIcon width={22} height={22} />
      </span>
      <span className="text-base font-semibold tracking-tight text-white">BusGo Ticketing</span>
    </div>
  );
}

function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function logout() {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }
  return (
    <button
      type="button"
      onClick={logout}
      disabled={busy}
      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white disabled:opacity-60"
    >
      <LogoutIcon />
      {busy ? "Logging out…" : "Log out"}
    </button>
  );
}

interface AppShellProps {
  user: { full_name: string; email: string; role: Role };
  children: ReactNode;
}

export function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menu = MENUS[user.role];

  const nav = (
    <nav aria-label="Main" className="flex-1 space-y-1">
      {menu.map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            aria-current={active ? "page" : undefined}
            className={`relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              active ? "bg-white/10 text-white" : "text-slate-300 hover:bg-white/5 hover:text-white"
            }`}
          >
            {active && (
              <span className="bg-brand-500 absolute inset-y-1.5 left-0 w-1 rounded-r" aria-hidden="true" />
            )}
            <Icon />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const userBlock = (
    <div className="space-y-3 border-t border-white/10 pt-4">
      <div className="px-3">
        <p className="truncate text-sm font-medium text-white">{user.full_name}</p>
        <p className="truncate text-xs text-slate-300">{user.email}</p>
        <span className="text-brand-100 mt-2 inline-flex rounded-full bg-white/10 px-2 py-0.5 text-xs font-medium">
          {ROLE_LABEL[user.role]}
        </span>
      </div>
      <LogoutButton />
    </div>
  );

  return (
    <div className="min-h-screen lg:flex">
      {/* Desktop sidebar */}
      <aside className="bg-brand-900 hidden w-64 shrink-0 flex-col gap-6 p-4 lg:sticky lg:top-0 lg:flex lg:h-screen print:hidden">
        <div className="px-2 pt-2">
          <Brand />
        </div>
        {nav}
        {userBlock}
      </aside>

      {/* Mobile top bar */}
      <header className="bg-brand-900 sticky top-0 z-30 flex items-center justify-between px-4 py-3 lg:hidden print:hidden">
        <Brand />
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          className="rounded-lg p-2 text-white hover:bg-white/10"
        >
          {open ? <CloseIcon /> : <MenuIcon />}
        </button>
      </header>
      {open && (
        <div id="mobile-nav" className="bg-brand-900 flex flex-col gap-4 px-4 pb-4 lg:hidden print:hidden">
          {nav}
          {userBlock}
        </div>
      )}

      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-7xl p-4 sm:p-6 print:max-w-none print:p-0">{children}</div>
      </main>
    </div>
  );
}
