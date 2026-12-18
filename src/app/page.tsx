import { io } from "next/cache";
import { Suspense } from "react";
import { bookableDays, chooseDate, clinicNow, upcomingSlots } from "@/lib/slots";
import { supabaseServer } from "@/lib/supabase-server";
import { BookingForm } from "./booking-form";

export default function Page({ searchParams }: PageProps<"/">) {
  return (
    <main className="mx-auto w-full max-w-lg px-4 pt-6 pb-16">
      <h1 className="text-2xl font-bold">Book an appointment</h1>
      <Suspense fallback={<p className="mt-6 text-lg">Loading free times…</p>}>
        <Booking searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Booking({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const { date: requested } = await searchParams;
  await io(); // read the clock on every request, never at build time
  const now = clinicNow();
  const date = chooseDate(requested, now);
  const taken = await takenTimes(date);
  return (
    <BookingForm
      days={bookableDays(now)}
      date={date}
      slots={taken && upcomingSlots(date, now).filter((time) => !taken.has(time))}
    />
  );
}

/** Booked times on this date, or null if the database could not be reached. */
async function takenTimes(date: string): Promise<Set<string> | null> {
  // Only the time is selected: patient details must never reach this public page.
  const { data, error } = await supabaseServer().from("bookings").select("slot_time").eq("slot_date", date);
  if (error) {
    console.error("Loading slots failed", error.code);
    return null;
  }
  return new Set(data.map((row) => String(row.slot_time).slice(0, 5)));
}
