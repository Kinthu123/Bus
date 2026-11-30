import type { Metadata } from "next";
import Link from "next/link";
import { BusIcon, BusIllustration } from "@/components/icons";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

// Split screen login (spec 0003, AC-5; spec 0004, AC-1, AC-2).
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="bg-brand-900 relative hidden flex-col justify-between overflow-hidden p-12 text-white lg:flex">
        <div className="flex items-center gap-2.5">
          <span className="rounded-lg bg-white/10 p-1.5">
            <BusIcon width={24} height={24} />
          </span>
          <span className="text-lg font-semibold tracking-tight">BusGo Ticketing</span>
        </div>
        <div>
          <BusIllustration className="w-full max-w-md" />
          <h2 className="mt-10 text-3xl font-semibold tracking-tight">
            Fast, simple bus ticketing for the counter.
          </h2>
          <p className="text-brand-100 mt-3 max-w-md">
            Manage buses, routes, and schedules. Book seats, issue tickets, and track sales in one place.
          </p>
        </div>
        <p className="text-brand-200 text-sm">DIT205 Bus Ticket Booking System</p>
        <div
          className="bg-brand-600/30 pointer-events-none absolute -top-24 -right-24 size-72 rounded-full blur-3xl"
          aria-hidden="true"
        />
      </section>

      <section className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="bg-brand-600 rounded-lg p-1.5 text-white">
              <BusIcon width={22} height={22} />
            </span>
            <span className="text-lg font-semibold tracking-tight">BusGo Ticketing</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Welcome back</h1>
          <p className="mt-1 text-sm text-slate-600">Log in as staff or as a customer.</p>
          <div className="mt-8">
            <LoginForm next={typeof next === "string" ? next : undefined} />
          </div>
          <p className="mt-6 text-center text-sm text-slate-600">
            New customer?{" "}
            <Link href="/register" className="text-brand-700 font-medium hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
