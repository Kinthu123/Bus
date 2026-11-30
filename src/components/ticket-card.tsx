import { BusIcon } from "@/components/icons";
import { formatBaht, formatDate, formatDateTime, formatTime, PAYMENT_LABEL } from "@/lib/format";
import type { PaymentMethod } from "@/lib/types";

export interface TicketView {
  ticket_number: string;
  issued_at: string;
  issued_by_name: string;
  booking_code: string;
  customer_name: string;
  customer_phone: string;
  seat_number: number;
  fare_paid: number;
  payment_method: PaymentMethod;
  origin: string;
  destination: string;
  departure_at: string;
  arrival_at: string | null;
  bus_name: string;
  bus_type: string;
  plate_number: string;
}

function Field({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">{label}</dt>
      <dd className={`mt-0.5 text-sm font-semibold text-slate-900 ${mono ? "font-mono" : ""}`}>{value}</dd>
    </div>
  );
}

/** Boarding pass style ticket (spec 0003, AC-7). Prints alone; the app shell hides in print. */
export function TicketCard({ t }: { t: TicketView }) {
  return (
    <article
      aria-label={`Ticket ${t.ticket_number}`}
      className="mx-auto max-w-2xl overflow-hidden rounded-[var(--radius-card)] border border-slate-300 bg-white shadow-sm print:shadow-none"
    >
      <header className="bg-brand-900 print:bg-brand-900 flex items-center justify-between px-6 py-4 text-white print:[-webkit-print-color-adjust:exact] print:[print-color-adjust:exact]">
        <div className="flex items-center gap-2.5">
          <BusIcon width={22} height={22} />
          <span className="font-semibold tracking-tight">BusGo Ticketing</span>
        </div>
        <span className="text-brand-100 text-xs font-medium tracking-widest uppercase">Bus ticket</span>
      </header>

      <div className="grid gap-6 p-6 sm:grid-cols-[1fr_auto]">
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <div>
              <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">From</p>
              <p className="text-2xl font-bold text-slate-900">{t.origin}</p>
              <p className="text-sm text-slate-600">{formatTime(t.departure_at)}</p>
            </div>
            <span className="flex-1 border-t-2 border-dashed border-slate-300" aria-hidden="true" />
            <BusIcon className="text-brand-600" />
            <span className="flex-1 border-t-2 border-dashed border-slate-300" aria-hidden="true" />
            <div className="text-right">
              <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">To</p>
              <p className="text-2xl font-bold text-slate-900">{t.destination}</p>
              <p className="text-sm text-slate-600">{t.arrival_at ? formatTime(t.arrival_at) : "-"}</p>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <Field label="Passenger" value={t.customer_name} />
            <Field label="Phone" value={t.customer_phone} />
            <Field label="Date" value={formatDate(t.departure_at)} />
            <Field label="Bus" value={`${t.bus_name} (${t.bus_type})`} />
            <Field label="Plate" value={t.plate_number} mono />
            <Field label="Booking" value={t.booking_code} mono />
          </dl>
        </div>

        <div className="bg-brand-50 flex flex-col items-center justify-center gap-1 rounded-[var(--radius-control)] px-8 py-4 text-center print:[-webkit-print-color-adjust:exact] print:[print-color-adjust:exact]">
          <p className="text-brand-700 text-xs font-medium tracking-wide uppercase">Seat</p>
          <p className="text-brand-700 text-5xl font-bold">{t.seat_number}</p>
        </div>
      </div>

      <div className="relative border-t-2 border-dashed border-slate-300" aria-hidden="true">
        <span className="absolute -top-3 -left-3 size-6 rounded-full bg-slate-50 print:bg-white" />
        <span className="absolute -top-3 -right-3 size-6 rounded-full bg-slate-50 print:bg-white" />
      </div>

      <footer className="grid grid-cols-2 gap-4 px-6 py-4 sm:grid-cols-4">
        <Field label="Ticket no." value={t.ticket_number} mono />
        <Field label="Fare" value={formatBaht(t.fare_paid)} />
        <Field label="Paid by" value={PAYMENT_LABEL[t.payment_method]} />
        <Field label="Issued" value={`${formatDateTime(t.issued_at)} · ${t.issued_by_name}`} />
      </footer>
    </article>
  );
}
