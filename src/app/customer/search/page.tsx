import type { Metadata } from "next";
import { TripSearch } from "@/components/trip-search";

export const metadata: Metadata = { title: "Search trips" };

// Customer trip search (spec 0005, AC-4).
export default async function CustomerSearchPage({ searchParams }: PageProps<"/customer/search">) {
  return (
    <TripSearch
      sp={await searchParams}
      basePath="/customer/search"
      bookBase="/customer/book"
      description="Find your trip, pick a seat, and get your ticket right away."
    />
  );
}
