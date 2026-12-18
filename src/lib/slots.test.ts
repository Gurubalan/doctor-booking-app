import { describe, expect, it } from "vitest";
import { SLOT_TIMES, bookableDays, chooseDate, clinicNow, formatDate, formatTime, upcomingSlots } from "./slots";

// 18 December 2026 is a Friday, so the 20th is a Sunday.
const friday = { date: "2026-12-18", time: "10:15" };

describe("slots", () => {
  it("offers 32 slots from 09:00 to 16:45", () => {
    expect(SLOT_TIMES).toHaveLength(32);
    expect(SLOT_TIMES[0]).toBe("09:00");
    expect(SLOT_TIMES.at(-1)).toBe("16:45");
  });

  it("reads the date and time in India, whatever the server timezone", () => {
    expect(clinicNow(new Date("2026-12-18T18:29:00Z"))).toEqual({ date: "2026-12-18", time: "23:59" });
    expect(clinicNow(new Date("2026-12-18T18:30:00Z"))).toEqual({ date: "2026-12-19", time: "00:00" });
  });

  it("lists 14 days across a year end, with Sundays closed", () => {
    const days = bookableDays({ date: "2026-12-25", time: "09:00" });
    expect(days).toHaveLength(14);
    expect(days.at(-1)!.date).toBe("2027-01-07");
    expect(days.filter((d) => d.closed).map((d) => d.date)).toEqual(["2026-12-27", "2027-01-03"]);
  });

  it("hides slots that have started today", () => {
    expect(upcomingSlots("2026-12-18", friday)[0]).toBe("10:30");
    expect(upcomingSlots("2026-12-19", friday)).toHaveLength(32);
  });

  it("offers nothing on Sundays, in the past, beyond 14 days, or for nonsense", () => {
    for (const date of ["2026-12-20", "2026-12-17", "2027-01-01", "2026-12-18' or 1=1", ""]) {
      expect(upcomingSlots(date, friday)).toEqual([]);
    }
  });

  it("falls back to the first day with slots left", () => {
    expect(chooseDate("2026-12-21", friday)).toBe("2026-12-21");
    expect(chooseDate("2026-12-20", friday)).toBe("2026-12-18");
    expect(chooseDate(["a", "b"], friday)).toBe("2026-12-18");
    expect(chooseDate(undefined, { date: "2026-12-19", time: "17:00" })).toBe("2026-12-21");
  });

  it("formats for patients", () => {
    expect(["09:00", "12:00", "16:45"].map(formatTime)).toEqual(["9:00 am", "12:00 pm", "4:45 pm"]);
    expect(formatDate("2026-12-18")).toMatch(/^Friday,? 18 December$/);
  });
});
