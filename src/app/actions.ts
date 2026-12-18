"use server";

import { refresh } from "next/cache";
import { parseName, parsePhone } from "@/lib/patient";
import { clinicNow, upcomingSlots } from "@/lib/slots";
import { supabaseServer } from "@/lib/supabase-server";

export type BookingRequest = {
  id: string;
  date: string;
  time: string;
  name: string;
  phone: string;
};

export type BookingResult =
  | { status: "confirmed"; date: string; time: string; name: string }
  | { status: "slot-gone"; message: string }
  | { status: "invalid"; nameError?: string; phoneError?: string }
  | { status: "failed"; message: string };

const UNIQUE_VIOLATION = "23505";
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const FAILED: BookingResult = {
  status: "failed",
  message: "Something went wrong and we could not confirm your booking. Please tap Confirm again.",
};

// Anyone can call this directly, so nothing the browser sends is trusted.
export async function bookSlot(request: BookingRequest): Promise<BookingResult> {
  const { id, date, time } = request;
  if (![id, date, time, request.name, request.phone].every((v) => typeof v === "string") || !UUID.test(id)) {
    return FAILED;
  }

  const name = parseName(request.name);
  const phone = parsePhone(request.phone);
  if (!name || !phone) {
    return {
      status: "invalid",
      nameError: name ? undefined : "Please enter your name.",
      phoneError: phone ? undefined : "Please enter a 10-digit mobile number.",
    };
  }

  if (!upcomingSlots(date, clinicNow()).includes(time)) {
    refresh();
    return { status: "slot-gone", message: "Sorry, that time can no longer be booked. Please pick another." };
  }

  const confirmed: BookingResult = { status: "confirmed", date, time, name };
  const supabase = supabaseServer();

  // Insert without checking first: the unique constraint decides who gets the slot.
  const { error } = await supabase
    .from("bookings")
    .insert({ id, slot_date: date, slot_time: time, patient_name: name, patient_phone: phone });

  if (!error) {
    refresh();
    return confirmed;
  }

  if (error.code === UNIQUE_VIOLATION) {
    // Either someone else has the slot, or this is the same patient retrying
    // after a dropped connection. Only their own phone knows the booking id.
    const { data: own, error: lookupError } = await supabase
      .from("bookings")
      .select("id")
      .match({ id, slot_date: date, slot_time: time })
      .maybeSingle();
    if (lookupError) {
      console.error("Booking lookup failed", lookupError.code);
      return FAILED;
    }
    refresh();
    return own
      ? confirmed
      : { status: "slot-gone", message: "Sorry, that slot was just taken. Please pick another." };
  }

  // Log the code only: Postgres error details can contain the patient's name and phone.
  console.error("Booking insert failed", error.code);
  return FAILED;
}
