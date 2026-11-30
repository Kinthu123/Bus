import Link from "next/link";
import { LockIcon } from "@/components/icons";
import { buttonClasses } from "@/components/ui/button";

// Rendered with HTTP 403 whenever forbidden() is called (spec 0004, AC-5).
export default function Forbidden() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="max-w-md rounded-[var(--radius-card)] border border-slate-200 bg-white p-8 text-center shadow-sm">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-red-50 text-red-600">
          <LockIcon width={24} height={24} />
        </span>
        <h1 className="mt-4 text-2xl font-semibold text-slate-900">Access denied</h1>
        <p className="mt-2 text-sm text-slate-600">
          Your role does not have permission to open this page. If you think this is a mistake, ask an admin.
        </p>
        <Link href="/seller" className={buttonClasses("primary", "md", "mt-6")}>
          Back to my dashboard
        </Link>
      </div>
    </main>
  );
}
