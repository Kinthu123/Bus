import type { Metadata } from "next";
import { BookTrip } from "@/components/book-trip";
import { requirePageUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Book a seat" };

// Customer: pick a seat and get the ticket at once (spec 0005, AC-5). Passenger details come from the account.
export default async function CustomerBookPage({ params }: PageProps<"/customer/book/[scheduleId]">) {
  const user = await requirePageUser(["customer"]);
  return (
    <BookTrip
      scheduleId={(await params).scheduleId}
      mode="customer"
      backHref="/customer/search"
      defaults={{ name: user.full_name, phone: user.phone, email: user.email }}
    />
  );
}
