// All dates ("2026-12-18") and times ("09:15") are the clinic's local time.
// The opening hours and closed day are also enforced in supabase/migrations.

const CLINIC_TIME_ZONE = "Asia/Kolkata";
const OPENS_AT_MINUTES = 9 * 60;
const CLOSES_AT_MINUTES = 17 * 60;
const SLOT_MINUTES = 15;
const DAYS_AHEAD = 14;

export type ClinicNow = { date: string; time: string };
export type Day = { date: string; closed: boolean };

export const SLOT_TIMES: string[] = [];
for (let m = OPENS_AT_MINUTES; m < CLOSES_AT_MINUTES; m += SLOT_MINUTES) {
  const hours = String(Math.floor(m / 60)).padStart(2, "0");
  const minutes = String(m % 60).padStart(2, "0");
  SLOT_TIMES.push(`${hours}:${minutes}`);
}

export function clinicNow(now: Date = new Date()): ClinicNow {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: CLINIC_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    time: `${get("hour")}:${get("minute")}`,
  };
}

// Calendar dates are handled as UTC midnight so the server's own timezone never matters.
const asUtc = (date: string) => new Date(`${date}T00:00:00Z`);

/** Today and the following days, 14 in all. */
export function bookableDays(now: ClinicNow): Day[] {
  return Array.from({ length: DAYS_AHEAD }, (_, i) => {
    const day = asUtc(now.date);
    day.setUTCDate(day.getUTCDate() + i);
    return {
      date: day.toISOString().slice(0, 10),
      closed: day.getUTCDay() === 0,
    };
  });
}

/** Slots on this date that the clinic offers and that have not started yet. */
export function upcomingSlots(date: string, now: ClinicNow): string[] {
  const day = bookableDays(now).find((d) => d.date === date);
  if (!day || day.closed) return [];
  if (date > now.date) return SLOT_TIMES;
  return SLOT_TIMES.filter((time) => time > now.time);
}

/** The requested date if it can be booked, otherwise the first day with slots left. */
export function chooseDate(requested: unknown, now: ClinicNow): string {
  const days = bookableDays(now);
  const match = days.find((d) => d.date === requested && !d.closed);
  return (match ?? days.find((d) => upcomingSlots(d.date, now).length > 0)!).date;
}

export function formatTime(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  const suffix = hours < 12 ? "am" : "pm";
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

export function formatDate(
  date: string,
  options: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" },
): string {
  return new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(asUtc(date));
}
