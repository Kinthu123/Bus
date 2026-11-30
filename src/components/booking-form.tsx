"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { SeatGrid } from "@/components/seat-grid";
import { Button } from "@/components/ui/button";
import { Alert, Card } from "@/components/ui/display";
import { Input, Select } from "@/components/ui/form";
import { formatBaht } from "@/lib/format";

interface BookingFormProps {
  /** "customer" books online: no payment choice, ticket issued at once (spec 0005). */
  mode: "seller" | "customer";
  defaults?: { name?: string; phone?: string | null; email?: string };
  scheduleId: number;
  seatCount: number;
  taken: number[];
  fare: number;
}

export function BookingForm({ mode, defaults, scheduleId, seatCount, taken, fare }: BookingFormProps) {
  const online = mode === "customer";
  const router = useRouter();
  const [seat, setSeat] = useState<number | null>(null);
  const [takenSeats, setTakenSeats] = useState(taken);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!seat) {
      setError("Pick a seat on the seat map first.");
      return;
    }
    const form = new FormData(event.currentTarget);
    setLoading(true);
    setError(null);
    setFields({});
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        schedule_id: scheduleId,
        seat_number: seat,
        customer_name: form.get("customer_name"),
        customer_phone: form.get("customer_phone"),
        customer_email: form.get("customer_email"),
        payment_method: online ? undefined : form.get("payment_method"),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setLoading(false);
      setError(data.error ?? "Could not save the booking.");
      setFields(data.fields ?? {});
      if (res.status === 409 && data.fields?.seat_number) {
        // Someone else just took this seat: mark it taken and clear the selection.
        setTakenSeats((t) => [...t, seat]);
        setSeat(null);
      }
      return;
    }
    router.push(online ? `/customer/bookings/${data.id}?created=1` : `/seller/bookings/${data.id}?created=1`);
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-6 lg:grid-cols-[auto_1fr]" noValidate>
      <Card title="1. Pick a seat" description={seat ? `Seat ${seat} selected` : "Tap a free seat"}>
        <SeatGrid seatCount={seatCount} taken={takenSeats} selected={seat} onSelect={setSeat} />
        {fields.seat_number && <p className="mt-2 text-sm text-red-700">{fields.seat_number}</p>}
      </Card>

      <Card title={online ? "2. Passenger details" : "2. Customer details"}>
        <div className="space-y-4">
          {error && <Alert tone="error">{error}</Alert>}
          <Input
            label={online ? "Passenger name" : "Customer name"}
            name="customer_name"
            required
            autoComplete="off"
            defaultValue={defaults?.name}
            error={fields.customer_name}
          />
          <Input
            label="Phone"
            name="customer_phone"
            type="tel"
            required
            placeholder="0812345678"
            autoComplete="off"
            defaultValue={defaults?.phone ?? undefined}
            error={fields.customer_phone}
          />
          <Input
            label="Email"
            name="customer_email"
            type="email"
            hint="Optional"
            autoComplete="off"
            defaultValue={defaults?.email}
            error={fields.customer_email}
          />
          {online ? (
            <p className="border-brand-200 bg-brand-50 text-brand-800 rounded-[var(--radius-control)] border px-4 py-3 text-sm">
              Paid online. Your ticket is issued as soon as you confirm.
            </p>
          ) : (
            <Select
              label="Payment method"
              name="payment_method"
              defaultValue="cash"
              required
              error={fields.payment_method}
            >
              <option value="cash">Cash</option>
              <option value="card">Card</option>
              <option value="qr">QR transfer</option>
            </Select>
          )}

          <div className="flex items-center justify-between rounded-[var(--radius-control)] bg-slate-50 px-4 py-3">
            <span className="text-sm text-slate-600">
              {seat ? `Seat ${seat}` : "No seat selected"} · {online ? "Total to pay" : "Total to collect"}
            </span>
            <span className="text-xl font-semibold text-slate-900">{formatBaht(fare)}</span>
          </div>

          <Button type="submit" loading={loading} className="w-full">
            {online ? "Confirm and get ticket" : "Confirm booking"}
          </Button>
        </div>
      </Card>
    </form>
  );
}
