"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TicketIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";

export function IssueTicketButton({ bookingId }: { bookingId: number }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function issue() {
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/bookings/${bookingId}/ticket`, { method: "POST" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Could not issue the ticket.");
      setLoading(false);
      return;
    }
    router.push(`/seller/bookings/${bookingId}/ticket`);
  }

  return (
    <span className="flex items-center gap-2">
      {error && (
        <span role="alert" className="text-sm text-red-700">
          {error}
        </span>
      )}
      <Button size="sm" onClick={issue} loading={loading}>
        <TicketIcon width={16} height={16} /> Issue ticket
      </Button>
    </span>
  );
}
