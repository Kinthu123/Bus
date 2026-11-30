import type { Metadata } from "next";
import { BookTrip } from "@/components/book-trip";

export const metadata: Metadata = { title: "Book a seat" };

// Seller: schedule details + seat pick + customer form (scope 7).
export default async function SellerBookPage({ params }: PageProps<"/seller/book/[scheduleId]">) {
  return <BookTrip scheduleId={(await params).scheduleId} mode="seller" backHref="/seller/search" />;
}
