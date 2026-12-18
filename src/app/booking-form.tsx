"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { MAX_NAME_LENGTH } from "@/lib/patient";
import { formatDate, formatTime, type Day } from "@/lib/slots";
import { bookSlot, type BookingResult } from "./actions";

type Props = {
  days: Day[];
  date: string;
  /** Free times on `date`, or null if they could not be loaded. */
  slots: string[] | null;
};

type Confirmed = Extract<BookingResult, { status: "confirmed" }>;
type Invalid = Extract<BookingResult, { status: "invalid" }>;
/** The id stays the same for every retry of one choice, so a retry can't book twice. */
type Choice = { id: string; date: string; time: string };

const primaryButton =
  "min-h-14 w-full rounded-xl bg-teal-800 px-4 text-lg font-semibold text-white active:bg-teal-900 disabled:bg-slate-500";
const input = "mt-1 block min-h-14 w-full rounded-xl border-2 border-slate-500 bg-white px-4 text-lg";
const errorText = "mt-1 text-base font-medium text-red-800";

// crypto.randomUUID only exists on https pages, which rules out testing from a phone on local wifi.
function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}

export function BookingForm({ days, date, slots }: Props) {
  const router = useRouter();
  const [loadingDate, startLoading] = useTransition();
  const [booking, startBooking] = useTransition();
  const [pickedDate, setPickedDate] = useState(date);
  const [choice, setChoice] = useState<Choice | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");
  const [invalid, setInvalid] = useState<Invalid | null>(null);
  const [confirmed, setConfirmed] = useState<Confirmed | null>(null);
  const details = useRef<HTMLFormElement>(null);
  const noticeBox = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (choice) details.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [choice]);

  useEffect(() => {
    if (notice) noticeBox.current?.scrollIntoView({ block: "center" });
  }, [notice]);

  useEffect(() => {
    if (confirmed) window.scrollTo(0, 0);
  }, [confirmed]);

  const shownDate = loadingDate ? pickedDate : date;

  function pickDate(next: string) {
    setPickedDate(next);
    setChoice(null);
    setNotice("");
    startLoading(() => router.replace(`/?date=${next}`, { scroll: false }));
  }

  function pickTime(time: string) {
    setNotice("");
    setFailure("");
    setInvalid(null);
    if (choice?.time !== time) setChoice({ id: newId(), date, time });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!choice || booking) return;
    setFailure("");
    setInvalid(null);
    startBooking(async () => {
      let result: BookingResult;
      try {
        result = await bookSlot({ ...choice, name, phone });
      } catch {
        result = {
          status: "failed",
          message:
            "We could not reach the clinic. Check your connection and tap Confirm again. You will not be booked twice.",
        };
      }
      if (result.status === "confirmed") {
        setConfirmed(result);
        setChoice(null);
      } else if (result.status === "slot-gone") {
        setNotice(result.message);
        setChoice(null);
      } else if (result.status === "invalid") {
        setInvalid(result);
      } else {
        setFailure(result.message);
      }
    });
  }

  if (confirmed) {
    return (
      <section role="status" className="mt-6 rounded-2xl border-2 border-teal-800 bg-white p-5">
        <h2 className="text-2xl font-bold text-teal-900">Booking confirmed</h2>
        <p className="mt-4 text-xl font-semibold">{formatDate(confirmed.date)}</p>
        <p className="text-3xl font-bold">{formatTime(confirmed.time)}</p>
        <p className="mt-4 text-lg break-words">Booked for {confirmed.name}</p>
        <p className="mt-4 text-base text-slate-700">
          Please take a screenshot. We do not send a text message.
        </p>
        <button
          type="button"
          className={`${primaryButton} mt-6`}
          onClick={() => {
            setConfirmed(null);
            setName("");
            setPhone("");
          }}
        >
          Book another appointment
        </button>
      </section>
    );
  }

  const morning = slots?.filter((time) => time < "12:00") ?? [];
  const afternoon = slots?.filter((time) => time >= "12:00") ?? [];

  return (
    <>
      <section aria-labelledby="date-heading" className="mt-6">
        <h2 id="date-heading" className="text-lg font-semibold">
          1. Pick a date
        </h2>
        <div className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-2">
          {days.map((day) => {
            const selected = day.date === shownDate;
            return (
              <button
                key={day.date}
                type="button"
                disabled={day.closed || booking}
                aria-pressed={selected}
                aria-label={`${formatDate(day.date)}${day.closed ? ", closed" : ""}`}
                onClick={() => pickDate(day.date)}
                className={`flex min-h-20 min-w-20 flex-col items-center justify-center rounded-xl border-2 text-base ${
                  selected
                    ? "border-teal-800 bg-teal-800 text-white"
                    : day.closed
                      ? "border-slate-200 bg-slate-200 text-slate-600"
                      : "border-slate-400 bg-white active:bg-teal-50"
                }`}
              >
                <span>{formatDate(day.date, { weekday: "short" })}</span>
                <span className="font-bold">
                  {day.closed ? "Closed" : formatDate(day.date, { day: "numeric", month: "short" })}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="time-heading" className="mt-6" aria-busy={loadingDate}>
        <h2 id="time-heading" className="text-lg font-semibold">
          2. Pick a time on {formatDate(shownDate)}
        </h2>
        <p
          ref={noticeBox}
          role="alert"
          className={notice ? "mt-2 rounded-xl border-2 border-red-800 bg-red-50 p-4 text-lg font-medium text-red-900" : ""}
        >
          {notice}
        </p>
        {loadingDate ? (
          <p className="mt-2 text-lg">Loading free times…</p>
        ) : slots === null ? (
          <div className="mt-2">
            <p className="text-lg">We could not load the free times.</p>
            <button
              type="button"
              className={`${primaryButton} mt-3`}
              onClick={() => startLoading(() => router.refresh())}
            >
              Try again
            </button>
          </div>
        ) : slots.length === 0 ? (
          <p className="mt-2 text-lg">No free slots on this day. Please pick another date.</p>
        ) : (
          [
            { label: "Morning", times: morning },
            { label: "Afternoon", times: afternoon },
          ].map(
            ({ label, times }) =>
              times.length > 0 && (
                <div key={label} className="mt-3">
                  <h3 className="text-base font-medium text-slate-700">{label}</h3>
                  <div className="mt-1 grid grid-cols-3 gap-2">
                    {times.map((time) => {
                      const selected = choice?.time === time;
                      return (
                        <button
                          key={time}
                          type="button"
                          disabled={booking}
                          aria-pressed={selected}
                          onClick={() => pickTime(time)}
                          className={`min-h-14 rounded-xl border-2 text-base font-semibold ${
                            selected
                              ? "border-teal-800 bg-teal-800 text-white"
                              : "border-teal-800 bg-white text-teal-900 active:bg-teal-50"
                          }`}
                        >
                          {formatTime(time)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ),
          )
        )}
      </section>

      {choice && (
        <form ref={details} onSubmit={submit} noValidate className="mt-8 scroll-mt-4">
          <h2 className="text-lg font-semibold">3. Your details</h2>
          <p className="mt-1 text-lg">
            {formatDate(choice.date)}, <strong>{formatTime(choice.time)}</strong>
          </p>

          <label className="mt-4 block text-lg font-medium">
            Name
            <input
              className={input}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setInvalid((old) => old && { ...old, nameError: undefined });
              }}
              autoComplete="name"
              maxLength={MAX_NAME_LENGTH}
              aria-invalid={!!invalid?.nameError}
              aria-describedby="name-error"
            />
          </label>
          <p id="name-error" role="alert" className={errorText}>
            {invalid?.nameError}
          </p>

          <label className="mt-4 block text-lg font-medium">
            Mobile number
            <input
              className={input}
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setInvalid((old) => old && { ...old, phoneError: undefined });
              }}
              type="tel"
              autoComplete="tel"
              aria-invalid={!!invalid?.phoneError}
              aria-describedby="phone-error"
            />
          </label>
          <p id="phone-error" role="alert" className={errorText}>
            {invalid?.phoneError}
          </p>

          <button type="submit" disabled={booking} className={`${primaryButton} mt-6`}>
            {booking ? "Confirming…" : "Confirm booking"}
          </button>
          <p role="alert" className={errorText}>
            {failure}
          </p>
        </form>
      )}
    </>
  );
}
