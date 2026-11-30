import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon, SearchIcon } from "@/components/icons";
import { buttonClasses } from "@/components/ui/button";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui/display";
import { searchSchedules, routeCities } from "@/lib/schedules";
import { formatBaht, formatDate, formatTime } from "@/lib/format";

export const metadata: Metadata = { title: "Search trips" };

const selectClass =
  "block h-10 w-full rounded-[var(--radius-control)] border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-brand-600";

// Seller schedule search (scope 6). A plain GET form, so the URL reflects the search.
export default async function SearchPage({ searchParams }: PageProps<"/seller/search">) {
  const sp = await searchParams;
  const origin = typeof sp.origin === "string" ? sp.origin : "";
  const destination = typeof sp.destination === "string" ? sp.destination : "";
  const date = typeof sp.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : "";

  const [cities, schedules] = await Promise.all([
    routeCities(),
    searchSchedules({
      origin: origin || undefined,
      destination: destination || undefined,
      date: date || undefined,
    }),
  ]);
  const filtered = Boolean(origin || destination || date);

  return (
    <>
      <PageHeader
        title="Search trips"
        description="Find an upcoming trip, then pick a seat for the customer."
      />

      <Card className="mb-6">
        <form method="get" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
          <div className="space-y-1.5">
            <label htmlFor="origin" className="block text-sm font-medium text-slate-800">
              From
            </label>
            <select id="origin" name="origin" defaultValue={origin} className={selectClass}>
              <option value="">Any departure city</option>
              {cities.origins.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="destination" className="block text-sm font-medium text-slate-800">
              To
            </label>
            <select id="destination" name="destination" defaultValue={destination} className={selectClass}>
              <option value="">Any destination</option>
              {cities.destinations.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="date" className="block text-sm font-medium text-slate-800">
              Travel date
            </label>
            <input id="date" name="date" type="date" defaultValue={date} className={selectClass} />
          </div>
          <div className="flex gap-2">
            <button type="submit" className={buttonClasses("primary", "md")}>
              <SearchIcon width={16} height={16} /> Search
            </button>
            {filtered && (
              <Link href="/seller/search" className={buttonClasses("ghost", "md")}>
                Clear
              </Link>
            )}
          </div>
        </form>
      </Card>

      <Card
        title={
          filtered
            ? `${schedules.length} matching trip${schedules.length === 1 ? "" : "s"}`
            : "All upcoming trips"
        }
        bodyClassName="p-0"
      >
        {schedules.length === 0 ? (
          <EmptyState message="No upcoming trips match your search. Try another date or route." />
        ) : (
          <ul className="divide-y divide-slate-100">
            {schedules.map((s) => {
              const full = s.seats_left <= 0;
              return (
                <li key={s.id} className="flex flex-wrap items-center gap-4 px-5 py-4 hover:bg-slate-50">
                  <div className="min-w-44">
                    <p className="text-sm text-slate-500">{formatDate(s.departure_at)}</p>
                    <p className="text-lg font-semibold text-slate-900">
                      {formatTime(s.departure_at)}
                      {s.arrival_at && (
                        <span className="text-sm font-normal text-slate-500">
                          {" "}
                          → {formatTime(s.arrival_at)}
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="min-w-48 flex-1">
                    <p className="flex items-center gap-2 font-medium text-slate-900">
                      {s.origin} <ArrowRightIcon width={16} height={16} className="text-slate-400" />{" "}
                      {s.destination}
                    </p>
                    <p className="text-sm text-slate-500">
                      {s.bus_name} · <span className="font-mono">{s.plate_number}</span> ·{" "}
                      <Badge tone="neutral">{s.bus_type}</Badge>
                    </p>
                  </div>
                  <div className="w-40 text-right">
                    <p className="text-lg font-semibold text-slate-900">{formatBaht(s.fare)}</p>
                    <p
                      className={`text-sm ${full ? "text-red-700" : s.seats_left <= 5 ? "text-amber-700" : "text-emerald-700"}`}
                    >
                      {full ? "Full" : `${s.seats_left} of ${s.seat_count} seats left`}
                    </p>
                  </div>
                  {full ? (
                    <span className={buttonClasses("secondary", "md", "pointer-events-none opacity-50")}>
                      Full
                    </span>
                  ) : (
                    <Link href={`/seller/book/${s.id}`} className={buttonClasses("primary", "md")}>
                      Select
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
