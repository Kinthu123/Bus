import type { Metadata } from "next";
import Link from "next/link";
import { BusIcon } from "@/components/icons";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Create account" };

// Customer self registration (spec 0005, AC-1).
export default function RegisterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-md rounded-[var(--radius-card)] border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-2.5">
          <span className="bg-brand-600 rounded-lg p-1.5 text-white">
            <BusIcon width={22} height={22} />
          </span>
          <span className="text-lg font-semibold tracking-tight">BusGo Ticketing</span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Create your account</h1>
        <p className="mt-1 text-sm text-slate-600">
          Book bus tickets online and keep all your trips in one place.
        </p>
        <div className="mt-6">
          <RegisterForm />
        </div>
        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link href="/login" className="text-brand-700 font-medium hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
