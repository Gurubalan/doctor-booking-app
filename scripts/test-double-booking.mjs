// Proves the double-booking guarantee against the real Supabase database.
// Run with: npm run test:db
// Uses a slot in 2099 and deletes only the rows it created.
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  console.error("Fill in SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local first.");
  process.exit(1);
}
const supabase = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } });

const ATTEMPTS = 20;
const MONDAY = "2099-01-05";
const SUNDAY = "2099-01-04";
const ids = [];

function book(slot_date, slot_time) {
  const id = randomUUID();
  ids.push(id);
  return supabase
    .from("bookings")
    .insert({ id, slot_date, slot_time, patient_name: "Automated test", patient_phone: "+919999999999" });
}

let failed = false;
function check(label, passed, detail) {
  console.log(`${passed ? "PASS" : "FAIL"}  ${label}${passed ? "" : `  (${detail})`}`);
  if (!passed) failed = true;
}

try {
  const results = await Promise.all(Array.from({ length: ATTEMPTS }, () => book(MONDAY, "10:00")));
  const codes = results.map((r) => (r.error ? r.error.code || r.error.message : "booked"));
  const booked = codes.filter((c) => c === "booked").length;
  const rejected = codes.filter((c) => c === "23505").length;
  check(
    `${ATTEMPTS} people book one slot at once: 1 succeeds, ${ATTEMPTS - 1} are rejected`,
    booked === 1 && rejected === ATTEMPTS - 1,
    `results: ${[...new Set(codes)].join(", ")}; booked ${booked}, rejected ${rejected}`,
  );

  for (const [label, date, time] of [
    ["9:07 am is rejected", MONDAY, "09:07"],
    ["8:45 am is rejected", MONDAY, "08:45"],
    ["5:00 pm is rejected", MONDAY, "17:00"],
    ["Sunday is rejected", SUNDAY, "10:00"],
  ]) {
    const { error } = await book(date, time);
    check(label, error?.code === "23514", error ? error.code || error.message : "it was accepted");
  }
} finally {
  const { error } = await supabase.from("bookings").delete().in("id", ids);
  check("test rows removed", !error, error?.message);
}
process.exit(failed ? 1 : 0);
