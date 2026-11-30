import type { Metadata } from "next";
import { TripSearch } from "@/components/trip-search";

export const metadata: Metadata = { title: "Search trips" };

// Seller schedule search (scope 6).
export default async function SellerSearchPage({ searchParams }: PageProps<"/seller/search">) {
  return (
    <TripSearch
      sp={await searchParams}
      basePath="/seller/search"
      bookBase="/seller/book"
      description="Find an upcoming trip, then pick a seat for the customer."
    />
  );
}
